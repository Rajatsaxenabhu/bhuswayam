from pathlib import Path
import shutil
import uuid
from app.api.schema.swayam import Make_workspace
from fastapi import HTTPException, UploadFile
from app.conf.settings import setting_obj
from sqlalchemy.ext.asyncio import AsyncSession
import os

from app.database.crud.swayam_crud import Workspace_Crud 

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


