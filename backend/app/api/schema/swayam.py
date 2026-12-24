from pydantic import BaseModel
from datetime import datetime

class Make_workspace(BaseModel):
    name:str
    description:str|None

class Get_workspace(Make_workspace):
    id:int
    is_valid:bool
    modified_at:datetime
    created_at:datetime


class Chunkcomplete(BaseModel):
    upload_id: str
    total_chunks: int
    filename: str
    workspace_id:int

class WorkspaceValid(BaseModel):
    work_id:int

class User_csv_return(BaseModel):
    workspace_id:int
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
