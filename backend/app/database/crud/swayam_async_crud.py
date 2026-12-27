from app.database.models.swayam import Workspace,Userdetails
from sqlalchemy import and_, func, select
from app.database.crud.base.async_base import CrudBase
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.schema.swayam import Make_workspace


class Workspace_Crud(CrudBase):
    def __init__(self,db: AsyncSession,Model=Workspace):
        super().__init__(db,Model)
        self.obj = None
    
    async def make_workspace(self,payload:dict):
        return await self.create(payload)
    
    async def get_workspace(self):
        query=select(self.Model).where(self.Model.is_valid.is_(True)).order_by(self.Model.id)
        return await self._pagination(self.db,query,True,1,1)

class Userdetails_Crud(CrudBase):
    def __init__(self,db: AsyncSession,Model=Userdetails):
        super().__init__(db,Model)
        self.obj = None

    async def get_count(self):
        query=select(func.count()).select_from(self.Model)
        result = await self.db.execute(query)
        return result.scalar_one()

    async def get_unq_filter(self,workspace_int:int) -> dict[str, list[dict]]:
        columns = {
            "Course_Name": self.Model.Course_Name,
            "Medal": self.Model.Medal,
            "Institue_Name": self.Model.Institue_Name,
            "Week": self.Model.Week,
        }
        response = {}
        for key, column in columns.items():
            query = (
                select(column, func.count())
                .where(self.Model.workspace_id == workspace_int, column != "")
                .group_by(column)
                .order_by(column)
            )
            result = await self.db.execute(query)
            response[key] = [{"value": value, "count": count} for value, count in result.all()]
        return response


    async def get_medal_counts(self) -> dict[str, int]:
        medal = func.lower(func.trim(self.Model.Medal))
        query = select(medal, func.count()).group_by(medal)
        result = await self.db.execute(query)
        return dict(result.all())
    
    async def get_photo_name(self,workspace_id:int) -> list[str]:
        query=select(self.Model.Photo_Name).where(self.Model.workspace_id == workspace_id)
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_qr_name(self,workspace_id:int) -> list[str]:
        query=select(self.Model.AppNo,self.Model.Course_Code).where(self.Model.workspace_id == workspace_id)
        result = await self.db.execute(query)
        return [f"{app_no}_{course}" for app_no,course in result.all()]
    
    async def get_works_user(self,workspace_id:int,all_data: bool = True, page: int = 1, page_size: int = 5,
                             filters: dict[str, list[str]] | None = None):
        query=select(self.Model).where(self.Model.workspace_id == workspace_id).order_by(self.Model.Name, self.Model.id)
        for column, values in (filters or {}).items():
            if values:
                query = query.where(getattr(self.Model, column).in_(values))
        return await self._pagination(self.db,query,all_data,page,page_size)

    async def get_works_user_certificate(self,workspace_id:int):
        query=select(self.Model).where(
            self.Model.workspace_id == workspace_id,
            func.lower(self.Model.Medal).not_in(["fail", "failed", "absent"]),
        )
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def download_certificate(self,user_id:int):
        query=select(self.Model).where(
            self.Model.id == user_id,
            func.lower(self.Model.Medal).not_in(["fail", "failed", "absent"]),
        )
        result = await self.db.execute(query)
        return result.scalars().first()
 