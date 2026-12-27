from pathlib import Path
import re
import shutil
import hashlib
import uuid
from app.api.schema.swayam import LoadWorkspace, Make_workspace
from fastapi import HTTPException, UploadFile
from app.conf.settings import setting_obj
from sqlalchemy.ext.asyncio import AsyncSession
import os
import pandas as pd
import glob
import zipfile
from app.database.crud.swayam_async_crud import Workspace_Crud ,Userdetails_Crud
from app.api.service.celery.bhucertificate import celery_certificate
from app.api.service.celery.task_update import dispatch_pending
from app.utils.name import user_file_name

class Upload_files:
    def __init__(self):
        self.chunk_dir=Path(setting_obj.TEMP_DIR+"/chunk_dir")
        self.temp_dir=Path(setting_obj.TEMP_DIR)
        os.makedirs(self.temp_dir, exist_ok=True)
        os.makedirs(self.chunk_dir, exist_ok=True)

    async def chunk_upload(self, file: UploadFile,upload_id:str,chunk_index: int) -> str:
        chunk_dir = self.chunk_dir / upload_id
        chunk_dir.mkdir(parents=True, exist_ok=True)
        chunk_path = chunk_dir / f"{chunk_index}.part"
        try:
            current_size = sum(
                f.stat().st_size for f in chunk_dir.glob("*.part")
            )

            with chunk_path.open("wb") as buffer:
                while True:
                    chunk = await file.read(1024 * 1024)  # 1MB
                    if not chunk:
                        break
                    current_size += len(chunk)
                    buffer.write(chunk)

        except Exception:
            shutil.rmtree(chunk_dir, ignore_errors=True)
            raise HTTPException(
                status_code=500,
                detail="Failed to write chunk"
            )
        return "Chunk uploaded successfully"

    async def _build_merge(self,filename:str,workspace:str,upload_id: str,file_ext: str,total_chunks: int):
        file_id = str(uuid.uuid4())
        chunk_dir = self.chunk_dir / upload_id
        if not chunk_dir.exists():
            raise HTTPException(status_code=404, detail="Upload id not found")

        file_path = Path(workspace) / f"{filename}"

        with file_path.open("wb") as output_file:
            for i in range(total_chunks):
                chunk_file = chunk_dir / f"{i}.part"
                if not chunk_file.exists():
                    raise HTTPException(
                        status_code=400,
                        detail=f"Missing chunk {i}"
                    )

                with chunk_file.open("rb") as cf:
                    shutil.copyfileobj(cf, output_file)

        shutil.rmtree(chunk_dir)
        return file_id,file_path
    
    async def merge_chunks(self, db:AsyncSession,upload_id: str,filename: str,total_chunks: int,workspace_id:int) -> str:
        file_ext = Path(filename).suffix.lower()
        if file_ext not in (".csv",".xlsx",".zip"):
            raise HTTPException(status_code=404, detail="Invalid file format ")
        workspace_obj=await Workspace_Crud(db).get(workspace_id)
        return await self._build_merge(filename,workspace_obj.storage_path,upload_id,file_ext,total_chunks)



class workspace:
    def __init__(self):
        self.store_dir=setting_obj.STORE_DIR
        self.temp_dir=setting_obj.TEMP_DIR

    async def new_workspace(self,db:AsyncSession,payload:Make_workspace):
        new_path = Path(self.temp_dir) / str(uuid.uuid4())
        new_path.mkdir(parents=True, exist_ok=True)
        new_payload = payload.model_dump()
        new_payload["storage_path"] = str(new_path)
        return await Workspace_Crud(db).make_workspace(new_payload)

    async def download_certificate(self,db:AsyncSession,user_id:int):
        user=await Userdetails_Crud(db).download_certificate(user_id)
        if user is None or not user.Certificate_path or not Path(user.Certificate_path).is_file():
            raise HTTPException(status_code=404, detail="Certificate not found")
        return Path(user.Certificate_path)
    
    async def dashboard(self,db:AsyncSession):
        work_count=await  Workspace_Crud(db).get_workspace()
        medals=await Userdetails_Crud(db).get_medal_counts()
        total=sum(medals.values())
        failed=sum(medals.get(name,0) for name in ("fail","failed","absent"))
        return {
            "workspace":work_count,
            "user":total,
            "passed_user":total-failed,
            "failed_user":failed,
            "gold_user":medals.get("gold",0),
            "silver_user":medals.get("silver",0),
            "bronze_user":medals.get("bronze",0),
        }
     

    async def load_workspace(self,db:AsyncSession,payload:LoadWorkspace):
        return await Userdetails_Crud(db).get_works_user(
            payload.work_id,payload.all_data,payload.page,payload.page_size,
            payload.filter.model_dump() if payload.filter else None)


    @staticmethod
    def _read_raw(path: str, **kwargs) -> pd.DataFrame:
        options = {"header": None, "dtype": str, "keep_default_na": False, **kwargs}
        try:
            if path.lower().endswith((".xlsx", ".xls")):
                return pd.read_excel(path, **options)
            return pd.read_csv(path, encoding="utf-8-sig", **options)
        except pd.errors.EmptyDataError:
            return pd.DataFrame()

    def _find_data_file(self, folder_path: str) -> str:
        candidates = [
            path
            for pattern in ("*.csv", "*.xlsx", "*.xls")
            for path in glob.glob(os.path.join(folder_path, pattern))
        ]
        if not candidates:
            raise HTTPException(status_code=404, detail="No CSV or Excel file has been uploaded for this workspace.")
        return max(candidates, key=os.path.getmtime)

    def _load_cells(self, data_file: str):
        try:
            header = self._read_raw(data_file, nrows=1)
            rows = self._read_raw(data_file, skiprows=1)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not read {os.path.basename(data_file)}: {exc}") from exc

        if header.empty:
            raise HTTPException(status_code=400, detail="The uploaded file is empty.")

        names = ["" if pd.isna(value) else str(value).strip() for value in header.iloc[0]]
        width = max(len(names), rows.shape[1])
        names += [""] * (width - len(names))

        cells = rows.reindex(columns=range(width)).fillna("").astype(str).apply(lambda col: col.str.strip())
        cells = cells[~(cells == "").all(axis=1)]
        return names, cells

    def _validate_csv(self, folder_path: str):
        required_columns = [
            str(col).strip()
            for col in self._read_raw(setting_obj.DUMMY_CSV, nrows=1).iloc[0]
        ]

        names, cells = self._load_cells(self._find_data_file(folder_path))
        blank = cells == ""

        named = [i for i, name in enumerate(names) if name]
        uploaded_columns = [names[i] for i in named]

        missing_columns = [col for col in required_columns if col not in uploaded_columns]
        extra_columns = list(dict.fromkeys(col for col in uploaded_columns if col not in required_columns))
        duplicate_columns = list(dict.fromkeys(col for col in uploaded_columns if uploaded_columns.count(col) > 1))

        empty_counts = {}
        for i in named:
            count = int(blank[i].sum())
            if count and names[i] not in empty_counts:
                empty_counts[names[i]] = count

        duplicate = self._duplicate_mask(names, cells)
        total_rows = int(len(blank))
        invalid = (blank[named].any(axis=1) | duplicate) if named else pd.Series(True, index=cells.index)
        invalid_rows = int(invalid.sum())

        return {
            "missing_columns": missing_columns or None,
            "extra_columns": extra_columns or None,
            "duplicate_columns": duplicate_columns or None,
            "empty_counts": empty_counts or None,
            "duplicate_rows": int(duplicate.sum()),
            "total_rows": total_rows,
            "invalid_rows": invalid_rows,
            "valid_rows": total_rows - invalid_rows
        }

    @staticmethod
    def _duplicate_mask(names: list[str], cells: pd.DataFrame) -> pd.Series:
        unique_keys = ["AppNo", "RollNo", "Course_Code"]
        if any(names.count(key) != 1 for key in unique_keys):
            return pd.Series(False, index=cells.index)
        keys = cells[[names.index(key) for key in unique_keys]]
        filled = (keys != "").all(axis=1)
        return keys.duplicated(keep=False) & filled

    def _clean_csv(self, folder_path: str) -> pd.DataFrame:
        report = self._validate_csv(folder_path)
        if report["missing_columns"] or report["duplicate_columns"]:
            raise HTTPException(status_code=400, detail="Fix the missing or duplicate columns before confirming.")

        names, cells = self._load_cells(self._find_data_file(folder_path))
        named = [i for i, name in enumerate(names) if name]
        keep = [i for i in named if names[i] != "S.No."]

        invalid = (cells[named] == "").any(axis=1) | self._duplicate_mask(names, cells)
        valid = cells[~invalid]
        clean = valid[keep]
        clean.columns = [names[i] for i in keep]
        clean = clean.reset_index(drop=True)

        if clean.empty:
            raise HTTPException(status_code=400, detail="The file has no valid rows to keep.")
        return clean

    async def validate_start(self,db:AsyncSession,workspace_id:int):
        workspace_obj=await Workspace_Crud(db).get(workspace_id)
        return self._validate_csv(workspace_obj.storage_path)

    async def save_details(self,db:AsyncSession,workspace_id:int):
        workspace_obj=await Workspace_Crud(db).get(workspace_id)
        clean = self._clean_csv(workspace_obj.storage_path)
        user_data = [
            {**row, "workspace_id": workspace_id}
            for row in clean.to_dict(orient="records")
        ]
        await Userdetails_Crud(db).create_many(user_data)


    @staticmethod
    def _file_key(name: str, valid_extensions: set[str]) -> str:
        path = Path(name.strip())
        return (path.stem if path.suffix.lower() in valid_extensions else path.name).lower()

    def _index_files(self, folder: Path, valid_extensions: set[str]) -> dict[str, str]:
        if not folder.is_dir():
            return {}
        return {
            self._file_key(path.name, valid_extensions): path.name
            for path in folder.iterdir()
            if path.suffix.lower() in valid_extensions
        }

    @staticmethod
    def _check_zip(zip_path: Path, target_path: Path, valid_extensions: set[str], names: list[str]) -> dict:
        extract_path = target_path.with_name(f"{target_path.name}_extracted")

        shutil.rmtree(extract_path, ignore_errors=True)
        shutil.rmtree(target_path, ignore_errors=True)
        extract_path.mkdir(parents=True, exist_ok=True)
        target_path.mkdir(parents=True, exist_ok=True)

        with zipfile.ZipFile(zip_path, "r") as zip_ref:
            zip_ref.extractall(extract_path)

        valid = 0
        invalid = 0
        found_files = []

        for root, _, files in os.walk(extract_path):
            for file in files:
                source_path = Path(root) / file

                if source_path.suffix.lower() in valid_extensions:
                    destination_path = target_path / file

                    if destination_path.exists():
                        destination_path = target_path / f"{source_path.stem}_{valid}{source_path.suffix}"

                    shutil.copy2(source_path, destination_path)
                    found_files.append(file)
                    valid += 1

                else:
                    invalid += 1
        shutil.rmtree(extract_path)

        expected = {workspace._file_key(name, valid_extensions): name for name in names}
        available = {workspace._file_key(file, valid_extensions): file for file in found_files}
        missing = sorted(name for key, name in expected.items() if key not in available)

        return {
            "total": valid + invalid,
            "valid": valid,
            "invalid": invalid,
            "expected": len(expected),
            "matched": len(expected) - len(missing),
            "missing": missing,

        }

    async def validate_pics(self, db: AsyncSession, workspace_id: int):

        workspace_obj = await Workspace_Crud(db).get(workspace_id)
        photo_names = await Userdetails_Crud(db).get_photo_name(workspace_id)
        workspace_path = Path(workspace_obj.storage_path)
        user_zip_path = workspace_path / "student.zip"

        if not user_zip_path.is_file():
            raise FileNotFoundError("ZIP file not found!")

        if not photo_names:
            raise HTTPException(status_code=400, detail="Confirm the student data before validating the photos.")

        result = self._check_zip(user_zip_path, workspace_path / "student", {".jpg", ".jpeg"}, photo_names)

        return {
            "total_images": result["total"],
            "valid_images": result["valid"],
            "invalid_images": result["invalid"],
            "expected_photos": result["expected"],
            "matched_photos": result["matched"],
            "missing_count": len(result["missing"]),
            "missing_photos": result["missing"],

        }

    async def validate_qr(self, db: AsyncSession, workspace_id: int):

        workspace_obj = await Workspace_Crud(db).get(workspace_id)
        qr_names = await Userdetails_Crud(db).get_works_user_certificate(workspace_id)
        workspace_path = Path(workspace_obj.storage_path)
        user_zip_path = workspace_path / "user_qr.zip"

        if not user_zip_path.is_file():
            raise FileNotFoundError("ZIP file not found!")

        if not len(qr_names):
            raise HTTPException(status_code=400, detail="Confirm the student data before validating the QR codes.")

        target_path = workspace_path / "user_qr"
        result = self._check_zip(user_zip_path, target_path, {".png"}, [])
        unique = len({hashlib.sha256(path.read_bytes()).digest() for path in target_path.iterdir()})
        expected = len(qr_names)

        if unique < expected:
            raise HTTPException(
                status_code=400,
                detail=f"The ZIP has {unique} unique QR images, but {expected} are needed.",
            )

        return {
            "total_qr": result["total"],
            "valid_qr": result["valid"],
            "invalid_qr": result["invalid"],
            "expected_qr": expected,
            "matched_qr": expected,
            "missing_count": 0,
            "missing_qr": [],
        }

    @staticmethod
    def _assign_qr(qr_dir: Path, users: list) -> None:
        targets = [qr_dir / f"{user_file_name(user)}.png" for user in users]
        waiting = [target for target in targets if not target.is_file()]
        free = sorted(
            (path for path in qr_dir.glob("*.png") if re.fullmatch(r"qr\d+", path.stem)),
            key=lambda path: int(path.stem[2:]),
        )

        if len(waiting) > len(free):
            raise HTTPException(
                status_code=400,
                detail=f"{len(waiting)} students need a QR code, but only {len(free)} are free.",
            )

        for qr, target in zip(free, waiting):
            qr.rename(target)

    async def complete_workspace(self,db:AsyncSession,workspace_id:int):
        workspace_obj = await Workspace_Crud(db).get(workspace_id)
        users = await Userdetails_Crud(db).get_works_user_certificate(workspace_id)
        users = sorted(users, key=lambda user: user.id)
        self._assign_qr(Path(workspace_obj.storage_path) / "user_qr", users)
        workspace_path=Path(shutil.move(Path(workspace_obj.storage_path),setting_obj.STORE_DIR))
        await Workspace_Crud(db).update({
                        "id":workspace_id,
                        "storage_path":str(workspace_path),
                        "is_valid":True})
        photos = self._index_files(workspace_path / "student", {".jpg", ".jpeg"})
        update_user=[]
        for user in users:
            photo = photos.get(self._file_key(user.Photo_Name, {".jpg", ".jpeg"}))
            update_user.append({
                "id":user.id,
                "Photo_path": str((workspace_path / "student" / photo).resolve()) if photo else None,
                "QR_Path": str((workspace_path / "user_qr" / f"{user_file_name(user)}.png").resolve()),
            })

        await Userdetails_Crud(db).update_many(update_user)
        return dispatch_pending(celery_certificate,kwargs={"workspace_id":workspace_id})