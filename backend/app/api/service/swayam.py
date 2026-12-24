from pathlib import Path
import shutil
import uuid
from app.api.schema.swayam import Make_workspace
from fastapi import HTTPException, UploadFile
from app.conf.settings import setting_obj
from sqlalchemy.ext.asyncio import AsyncSession
import os
import pandas as pd
import glob
import zipfile
from collections import Counter
from app.database.crud.swayam_crud import Workspace_Crud ,Userdetails_Crud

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
            for col in pd.read_csv(setting_obj.DUMMY_CSV, nrows=0, encoding="utf-8-sig").columns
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
        unique_keys = ["AppNo", "RollNo"]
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

    async def validate_pics(self,db:AsyncSession,workspace_id:int):
        workspace_obj=await Workspace_Crud(db).get(workspace_id)
        user_zip_path = Path(workspace_obj.storage_path) / "student.zip"
        if not os.path.isfile(user_zip_path):
            raise FileNotFoundError("ZIP file not found!")
        folder_path = os.path.splitext(user_zip_path)[0]
        os.makedirs(folder_path, exist_ok=True)

        with zipfile.ZipFile(user_zip_path, "r") as zip_ref:
            zip_ref.extractall(folder_path)
        extensions = ["jpg", "jpeg", "png"]

        file_counts = Counter({ext: 0 for ext in extensions})
        for root, _, files in os.walk(folder_path):
            for file in files:
                ext = os.path.splitext(file)[1].lower().lstrip(".")

                if ext:
                    file_counts[ext] += 1

        print(dict(file_counts))


    async def validate_qr(self,db:AsyncSession,workspace_id:int):
        workspace_obj=await Workspace_Crud(db).get(workspace_id)
        user_zip_path = Path(workspace_obj.storage_path) / "user_qr.zip"
        if not os.path.isfile(user_zip_path):
            raise FileNotFoundError("ZIP file not found!")
        folder_path = os.path.splitext(user_zip_path)[0]
        os.makedirs(folder_path, exist_ok=True)

        with zipfile.ZipFile(user_zip_path, "r") as zip_ref:
            zip_ref.extractall(folder_path)
        extensions = ["jpg", "jpeg", "png"]

        file_counts = Counter({ext: 0 for ext in extensions})
        for root, _, files in os.walk(folder_path):
            for file in files:
                ext = os.path.splitext(file)[1].lower().lstrip(".")

                if ext:
                    file_counts[ext] += 1

        print(dict(file_counts))