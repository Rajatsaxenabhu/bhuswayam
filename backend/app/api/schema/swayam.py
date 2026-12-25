from pydantic import BaseModel, Field
from datetime import datetime

class Make_workspace(BaseModel):
    name:str
    description:str|None

class Get_workspace(Make_workspace):
    id:int
    is_valid:bool
    modified_at:datetime
    created_at:datetime

class Dash_workspace(BaseModel):
    workspace:list[Get_workspace]
    user:int
    passed_user:int
    failed_user:int
    gold_user:int
    silver_user:int
    bronze_user:int

class Chunkcomplete(BaseModel):
    upload_id: str
    total_chunks: int
    filename: str
    workspace_id:int

class WorkspaceValid(BaseModel):
    work_id:int

class LoadWorkspace(BaseModel):
    work_id:int
    all_data: bool = True
    page: int = 1
    page_size: int = 5

class User_csv_return(BaseModel):
    workspace_id:int
    id:int = Field(serialization_alias="S.No")
    Name: str
    AppNo: str
    RollNo: str
    Course_Code: str
    Course_Name: str
    Internal_Marks: str
    External_Marks: str
    Total_Percentage: str
    Medal: str
    Institue_Name: str
    Photo_Name:str
    Credits: str
    QR_Code:str
    Semester:str
    Course_Coordinator_Name:str
    Week: str


class PhotoValidateResp(BaseModel):
    total_images: int
    valid_images: int
    invalid_images: int
    expected_photos: int
    matched_photos: int
    missing_count: int
    missing_photos: list[str]


class QrValidateResp(BaseModel):
    total_qr: int
    valid_qr: int
    invalid_qr: int
    expected_qr: int
    matched_qr: int
    missing_count: int
    missing_qr: list[str]
