from fastapi import APIRouter, status,UploadFile,File,Header
from fastapi.responses import FileResponse
from app.api.schema.swayam import Dash_workspace, Workspace_Unq_column_value,LoadWorkspace, Make_workspace,Chunkcomplete,Get_workspace, User_csv_return, Workspace_Unq_column, WorkspaceValid, PhotoValidateResp, QrValidateResp
from app.utils.exception import validate
from app.database.config.dependency import db_read,db_write
from app.api.service.swayam import Upload_files,workspace
from app.conf.settings import setting_obj
from app.database.crud.swayam_async_crud import Userdetails_Crud
router = APIRouter()


@router.post("/new_workspace", status_code=status.HTTP_201_CREATED,response_model=Get_workspace)
@validate
async def new_workspace(db: db_write,payload:Make_workspace):
    return await workspace().new_workspace(db,payload)

@router.get("/dashboard", status_code=status.HTTP_201_CREATED,response_model=Dash_workspace)
@validate
async def dash_workspace(db: db_read):
    return await workspace().dashboard(db)


@router.get("/workspace_filter/{workspace_id}", status_code=status.HTTP_201_CREATED,response_model=Workspace_Unq_column_value)
@validate
async def load_workspace(db: db_read,workspace_id:int):
    return await Userdetails_Crud(db).get_unq_filter(workspace_id)


@router.post("/load_workspace", status_code=status.HTTP_201_CREATED,response_model=list[User_csv_return])
@validate
async def load_workspace(db: db_read,payload:LoadWorkspace):
    return await workspace().load_workspace(db,payload)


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




@router.get("/download_certificate/{id}", status_code=status.HTTP_200_OK)
async def download_raster(db:db_read,id: int):
    file_path=await workspace().download_certificate(db,id)
    return FileResponse(
        file_path,
        media_type="application/pdf",
        filename=file_path.name,
    )

@router.get("/get_dummy_csv",status_code=status.HTTP_201_CREATED)
async def get_dummy():
    """ return dummy file """
    return FileResponse(
        path=setting_obj.DUMMY_CSV,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )

@router.post("/users_detail_valid",status_code=status.HTTP_201_CREATED)
async def workspace_valid(db:db_read,payload:WorkspaceValid):
    """ validate users detail done """
    return await workspace().validate_start(db,payload.work_id)

@router.post("/confirm_detail_valid",status_code=status.HTTP_201_CREATED)
async def workspace_valid(db:db_write,payload:WorkspaceValid):
    """ confirm users detail done """
    await workspace().save_details(db,payload.work_id)

# student pic api
@router.post("/student_pic_valid",status_code=status.HTTP_201_CREATED,response_model=PhotoValidateResp)
async def student_pic_valid(db:db_read,payload:WorkspaceValid):
    """ validate users detail done """
    return await workspace().validate_pics(db,payload.work_id)

@router.post("/qr_valid",status_code=status.HTTP_201_CREATED,response_model=QrValidateResp)
async def qr_valid(db:db_read,payload:WorkspaceValid):
    """ validate qr detail done """
    return await workspace().validate_qr(db,payload.work_id)

@router.post("/complete_workspace",status_code=status.HTTP_201_CREATED)
async def complete_valid(db:db_write,payload:WorkspaceValid):
    """ complete workspace """
    return await workspace().complete_workspace(db,payload.work_id)

