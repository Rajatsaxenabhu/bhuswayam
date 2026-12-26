import os

from app.database.models.base import Base
from sqlalchemy.orm import Mapped, mapped_column,relationship
from sqlalchemy import String, Boolean,ForeignKey, UniqueConstraint


class Workspace(Base):
    __tablename__ = "workspace"

    name: Mapped[str] = mapped_column(String(100),nullable=False,unique=True)
    description: Mapped[str] = mapped_column(String(500),nullable=True)
    storage_path: Mapped[str] = mapped_column(String,nullable=False)
    is_valid: Mapped[bool] = mapped_column(Boolean,nullable=False,default=False)
    user_details: Mapped[list["Userdetails"]] = relationship(
        back_populates="workspace",
        cascade="all, delete-orphan"
    )

class Userdetails(Base):
    __tablename__ = "user_detail"

    __table_args__ = (
        UniqueConstraint("AppNo", "RollNo", "Course_Code", "workspace_id", name="uq_appno_rollno"),
    )

    workspace_id: Mapped[int] = mapped_column(
        ForeignKey("workspace.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    workspace: Mapped["Workspace"] = relationship(
        back_populates="user_details"
    )

    Name: Mapped[str] = mapped_column(String(255), nullable=False)
    AppNo: Mapped[str] = mapped_column(String(50), nullable=False)
    RollNo: Mapped[str] = mapped_column(String(50), nullable=False)
    Course_Code: Mapped[str] = mapped_column(String(100), nullable=False)
    Course_Name: Mapped[str] = mapped_column(String(255), nullable=False)
    Internal_Marks: Mapped[str] = mapped_column(String(20), nullable=False)
    External_Marks: Mapped[str] = mapped_column(String(20), nullable=False)
    Total_Percentage: Mapped[str] = mapped_column(String(20), nullable=False)
    Medal: Mapped[str] = mapped_column(String(50), nullable=False)
    Institue_Name: Mapped[str] = mapped_column(String(255), nullable=False)
    Institue_Code:Mapped[str]=mapped_column(String(255),nullable=False)
    Photo_Name: Mapped[str] = mapped_column(String(150), nullable=False)
    Credits: Mapped[str] = mapped_column(String(20), nullable=False)
    Semester: Mapped[str] = mapped_column(String(100), nullable=False)
    Course_Coordinator_Name: Mapped[str] = mapped_column(String(255), nullable=False)
    Week: Mapped[str] = mapped_column(String(20), nullable=False)
    Photo_path: Mapped[str] = mapped_column(String(255), nullable=True)
    QR_Path: Mapped[str] = mapped_column(String(255), nullable=True)
    Certificate_path:Mapped[str] = mapped_column(String(255), nullable=True)

    @property
    def QR_Name(self):
        if self.QR_Path:
            return os.path.splitext(os.path.basename(self.QR_Path))[0]
        return None
    
    @property
    def Certificate_Name(self):
        if self.Certificate_path:
            return os.path.splitext(os.path.basename(self.Certificate_path))[0]
        return None