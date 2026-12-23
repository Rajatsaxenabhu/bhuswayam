from fastapi import APIRouter, Depends,status,UploadFile,File,Header
from app.api.schema.swayam import Make_workspace,Chunkcomplete,Get_workspace
from app.utils.exception import validate
from app.database.config.dependency import db_read,db_write
from app.api.service.swayam import Upload_files,workspace
router = APIRouter()


@router.post("/new_workspace", status_code=status.HTTP_201_CREATED,response_model=Get_workspace)
@validate
async def new_workspace(db: db_write,payload:Make_workspace):
    return await workspace().new_workspace(db,payload)



@router.post("/upload_data_chunk",status_code=status.HTTP_201_CREATED)
@validate
async def upload_data_chunk(
    file: UploadFile = File(...),
    upload_id: str = Header(...),
    chunk_index: int = Header(...),
    
):
    return await Upload_files().chunk_upload(file,upload_id,chunk_index) 


@router.post("/upload/complete",status_code=status.HTTP_201_CREATED)
async def complete_upload(db:db_read,payload:Chunkcomplete):
    """   Merge all chunks into final file.  """
    return await Upload_files().merge_chunks(db,payload.upload_id,payload.filename,payload.total_chunks,payload.workspace_id)

