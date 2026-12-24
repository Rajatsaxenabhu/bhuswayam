from app.database.models.swayam import Workspace,Userdetails
from sqlalchemy import and_, select
from app.database.crud.base.async_base import CrudBase
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.schema.swayam import Make_workspace


class Workspace_Crud(CrudBase):
    def __init__(self,db: AsyncSession,Model=Workspace):
        super().__init__(db,Model)
        self.obj = None
    
    async def make_workspace(self,payload:dict):
        return await self.create(payload)

class Userdetails_Crud(CrudBase):
    def __init__(self,db: AsyncSession,Model=Userdetails):
        super().__init__(db,Model)
        self.obj = None

    
    

