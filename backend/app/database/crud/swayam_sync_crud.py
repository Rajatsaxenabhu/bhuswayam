from app.database.models.swayam import Workspace,Userdetails
from sqlalchemy import func
from app.database.crud.base.sync_base import CrudBase
from sqlalchemy.orm import Session


class Workspace_Crud(CrudBase):
    def __init__(self,db: Session,Model=Workspace):
        super().__init__(db,Model)
        self.obj = None

    def make_workspace(self,payload:dict):
        return self.create(payload)

    def get_workspace(self):
        query=self.db.query(self.Model).filter(self.Model.is_valid.is_(True)).order_by(self.Model.id)
        return self._pagination(query,True,1,1)

class Userdetails_Crud(CrudBase):
    def __init__(self,db: Session,Model=Userdetails):
        super().__init__(db,Model)
        self.obj = None

    def get_count(self):
        return self.db.query(func.count()).select_from(self.Model).scalar()

    def get_medal_counts(self) -> dict[str, int]:
        medal = func.lower(func.trim(self.Model.Medal))
        rows = self.db.query(medal, func.count()).group_by(medal).all()
        return dict(rows)

    def get_photo_name(self,workspace_id:int) -> list[str]:
        rows=self.db.query(self.Model.Photo_Name).filter(self.Model.workspace_id == workspace_id).all()
        return [name for (name,) in rows]

    def get_qr_name(self,workspace_id:int) -> list[str]:
        rows=self.db.query(self.Model.AppNo,self.Model.Course_Code).filter(self.Model.workspace_id == workspace_id).all()
        return [f"{app_no}_{course}" for app_no,course in rows]

    def get_works_user(self,workspace_id:int,all_data: bool = True, page: int = 1, page_size: int = 5):
        query=self.db.query(self.Model).filter(self.Model.workspace_id == workspace_id).order_by(self.Model.id)
        return self._pagination(query,all_data,page,page_size)

    def get_by_ids(self,ids:list[int]):
        return self.db.query(self.Model).filter(self.Model.id.in_(ids)).order_by(self.Model.id).all()

    def get_works_user_certificate(self,workspace_id:int):
        return self.db.query(self.Model).filter(
            self.Model.workspace_id == workspace_id,
            func.lower(self.Model.Medal).not_in(["fail", "failed", "absent"]),
        ).all()
    