from app.database.models.base import Base
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String, Boolean


class Workspace(Base):
    __tablename__ = "workspace"

    name: Mapped[str] = mapped_column(String(100),nullable=False,unique=True)
    description: Mapped[str] = mapped_column(String(500),nullable=True)
    storage_path: Mapped[str] = mapped_column(String,nullable=False)
    is_valid: Mapped[bool] = mapped_column(Boolean,nullable=False,default=False)


# class Userdetails(Base):
#     __tablename__ = "user_detail"
    
#     pass