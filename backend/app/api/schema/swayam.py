from pydantic import BaseModel, Field, model_validator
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


class Workspace_Unq_column_value(BaseModel):
    Course_Name:list[dict] 
    Medal:list[dict] 
    Institue_Name:list[dict] 
    Week:list[dict] 


class Workspace_Unq_column(BaseModel):
    Course_Name:list[str] = []
    Medal:list[str] = []
    Institue_Name:list[str] = []
    Week:list[str] = []

class LoadWorkspace(BaseModel):
    work_id:int
    all_data: bool = True
    page: int = 1
    page_size: int = 5
    filter:Workspace_Unq_column | None = None

class User_csv_return(BaseModel):
    workspace_id:int
    id:int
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
    Institue_Code: str
    Photo_Name:str
    Credits: str
    Semester:str
    Course_Coordinator_Name:str
    Week: str
    QR_Name: str | None = None
    Certificate_path: str | None = Field(default=None, exclude=True)
    Certificate: bool = False

    @model_validator(mode="after")
    def set_certificate(self):
        self.Certificate = bool(self.Certificate_path)
        return self
    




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
