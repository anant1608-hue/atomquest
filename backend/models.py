from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum


class UserRole(str, enum.Enum):
    employee = "employee"
    manager = "manager"
    admin = "admin"


class GoalStatus(str, enum.Enum):
    draft = "draft"
    submitted = "submitted"
    approved = "approved"
    returned = "returned"


class ProgressStatus(str, enum.Enum):
    not_started = "not_started"
    on_track = "on_track"
    completed = "completed"


class UoMType(str, enum.Enum):
    min = "min"       # Higher is better (Sales Revenue)
    max = "max"       # Lower is better (TAT, Cost)
    timeline = "timeline"
    zero = "zero"     # Zero = Success


class Quarter(str, enum.Enum):
    Q1 = "Q1"
    Q2 = "Q2"
    Q3 = "Q3"
    Q4 = "Q4"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(SAEnum(UserRole), default=UserRole.employee)
    department = Column(String, nullable=True)
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    manager = relationship("User", remote_side=[id], back_populates="reports")
    reports = relationship("User", back_populates="manager")
    goals = relationship("Goal", foreign_keys="Goal.employee_id", back_populates="employee")
    checkin_comments = relationship("CheckinComment", back_populates="manager")


class CycleConfig(Base):
    __tablename__ = "cycle_configs"

    id = Column(Integer, primary_key=True, index=True)
    cycle_year = Column(Integer, nullable=False)
    phase = Column(String, nullable=False)  # goal_setting, Q1, Q2, Q3, Q4
    window_open = Column(DateTime(timezone=True), nullable=False)
    window_close = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Goal(Base):
    __tablename__ = "goals"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    cycle_year = Column(Integer, nullable=False, default=2024)

    thrust_area = Column(String, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    uom = Column(SAEnum(UoMType), nullable=False)
    target = Column(Float, nullable=False)
    weightage = Column(Float, nullable=False)  # percentage, sum must = 100

    status = Column(SAEnum(GoalStatus), default=GoalStatus.draft)
    is_locked = Column(Boolean, default=False)
    is_shared = Column(Boolean, default=False)
    parent_goal_id = Column(Integer, ForeignKey("goals.id"), nullable=True)
    primary_owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    manager_comment = Column(Text, nullable=True)
    submitted_at = Column(DateTime(timezone=True), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    employee = relationship("User", foreign_keys=[employee_id], back_populates="goals")
    primary_owner = relationship("User", foreign_keys=[primary_owner_id])
    parent_goal = relationship("Goal", remote_side=[id])
    achievements = relationship("Achievement", back_populates="goal")
    audit_logs = relationship("AuditLog", back_populates="goal")


class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(Integer, ForeignKey("goals.id"), nullable=False)
    quarter = Column(SAEnum(Quarter), nullable=False)
    cycle_year = Column(Integer, nullable=False)
    actual = Column(Float, nullable=True)
    progress_status = Column(SAEnum(ProgressStatus), default=ProgressStatus.not_started)
    completion_date = Column(DateTime(timezone=True), nullable=True)
    score = Column(Float, nullable=True)  # computed
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    goal = relationship("Goal", back_populates="achievements")
    checkin_comments = relationship("CheckinComment", back_populates="achievement")


class CheckinComment(Base):
    __tablename__ = "checkin_comments"

    id = Column(Integer, primary_key=True, index=True)
    achievement_id = Column(Integer, ForeignKey("achievements.id"), nullable=False)
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    achievement = relationship("Achievement", back_populates="checkin_comments")
    manager = relationship("User", back_populates="checkin_comments")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(Integer, ForeignKey("goals.id"), nullable=False)
    changed_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    field_changed = Column(String, nullable=False)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    changed_at = Column(DateTime(timezone=True), server_default=func.now())

    goal = relationship("Goal", back_populates="audit_logs")
    user = relationship("User")
