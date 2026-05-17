from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from database import get_db
import models
from auth_utils import get_current_user, get_password_hash

router = APIRouter()


class CycleCreate(BaseModel):
    cycle_year: int
    phase: str
    window_open: datetime
    window_close: datetime


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: str
    department: Optional[str] = None
    manager_id: Optional[int] = None


@router.get("/cycles")
def get_cycles(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cycles = db.query(models.CycleConfig).all()
    return [
        {
            "id": c.id,
            "cycle_year": c.cycle_year,
            "phase": c.phase,
            "window_open": c.window_open,
            "window_close": c.window_close,
            "is_active": c.is_active,
        }
        for c in cycles
    ]


@router.post("/cycles")
def create_cycle(
    data: CycleCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage cycles")

    cycle = models.CycleConfig(
        cycle_year=data.cycle_year,
        phase=data.phase,
        window_open=data.window_open,
        window_close=data.window_close,
        created_by=current_user.id
    )
    db.add(cycle)
    db.commit()
    db.refresh(cycle)
    return cycle


@router.put("/cycles/{cycle_id}/toggle")
def toggle_cycle(
    cycle_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage cycles")

    cycle = db.query(models.CycleConfig).filter(models.CycleConfig.id == cycle_id).first()
    if not cycle:
        raise HTTPException(status_code=404, detail="Cycle not found")

    cycle.is_active = not cycle.is_active
    db.commit()
    return {"message": "Cycle toggled", "is_active": cycle.is_active}


@router.get("/audit-logs")
def get_audit_logs(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view audit logs")

    logs = db.query(models.AuditLog).order_by(models.AuditLog.changed_at.desc()).limit(200).all()
    return [
        {
            "id": l.id,
            "goal_id": l.goal_id,
            "goal_title": l.goal.title if l.goal else None,
            "changed_by": l.user.name if l.user else None,
            "field_changed": l.field_changed,
            "old_value": l.old_value,
            "new_value": l.new_value,
            "changed_at": l.changed_at,
        }
        for l in logs
    ]


@router.get("/users")
def list_users(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view all users")

    users = db.query(models.User).all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "department": u.department,
            "manager_id": u.manager_id,
            "manager_name": u.manager.name if u.manager else None,
            "is_active": u.is_active,
        }
        for u in users
    ]


@router.post("/users")
def create_user(
    data: UserCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create users")

    existing = db.query(models.User).filter(models.User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")

    user = models.User(
        name=data.name,
        email=data.email,
        hashed_password=get_password_hash(data.password),
        role=data.role,
        department=data.department,
        manager_id=data.manager_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role}


@router.get("/completion-dashboard")
def completion_dashboard(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    employees = db.query(models.User).filter(models.User.role == "employee").all()
    quarters = ["Q1", "Q2", "Q3", "Q4"]
    result = []

    for emp in employees:
        goals = db.query(models.Goal).filter(
            models.Goal.employee_id == emp.id,
            models.Goal.cycle_year == cycle_year
        ).all()

        goal_count = len(goals)
        approved_count = len([g for g in goals if g.status == "approved"])

        quarter_completion = {}
        for q in quarters:
            if approved_count == 0:
                quarter_completion[q] = False
            else:
                # Check if all approved goals have achievements logged for this quarter
                approved_goal_ids = [g.id for g in goals if g.status == "approved"]
                ach_count = db.query(models.Achievement).filter(
                    models.Achievement.goal_id.in_(approved_goal_ids),
                    models.Achievement.quarter == q,
                    models.Achievement.actual != None
                ).count()
                quarter_completion[q] = ach_count >= len(approved_goal_ids)

        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "department": emp.department,
            "manager_name": emp.manager.name if emp.manager else None,
            "goal_count": goal_count,
            "approved_count": approved_count,
            "goals_submitted": any(g.status in ["submitted", "approved"] for g in goals),
            "quarter_completion": quarter_completion,
        })

    return result
