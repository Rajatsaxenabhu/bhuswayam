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
