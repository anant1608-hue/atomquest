from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime
from database import get_db
import models
from auth_utils import get_current_user

router = APIRouter()

THRUST_AREAS = [
    "Revenue Growth", "Cost Optimization", "Customer Satisfaction",
    "Operational Excellence", "People Development", "Innovation",
    "Compliance & Risk", "Digital Transformation"
]


class GoalCreate(BaseModel):
    thrust_area: str
    title: str
    description: Optional[str] = None
    uom: str
    target: float
    weightage: float
    cycle_year: int = 2024


class GoalUpdate(BaseModel):
    thrust_area: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    uom: Optional[str] = None
    target: Optional[float] = None
    weightage: Optional[float] = None


class GoalApproval(BaseModel):
    action: str  # "approve" or "return"
    comment: Optional[str] = None
    updated_goals: Optional[List[dict]] = None  # inline edits


class SharedGoalPush(BaseModel):
    thrust_area: str
    title: str
    description: Optional[str] = None
    uom: str
    target: float
    employee_ids: List[int]
    cycle_year: int = 2024


def goal_to_dict(goal: models.Goal):
    return {
        "id": goal.id,
        "employee_id": goal.employee_id,
        "employee_name": goal.employee.name if goal.employee else None,
        "cycle_year": goal.cycle_year,
        "thrust_area": goal.thrust_area,
        "title": goal.title,
        "description": goal.description,
        "uom": goal.uom,
        "target": goal.target,
        "weightage": goal.weightage,
        "status": goal.status,
        "is_locked": goal.is_locked,
        "is_shared": goal.is_shared,
        "parent_goal_id": goal.parent_goal_id,
        "manager_comment": goal.manager_comment,
        "submitted_at": goal.submitted_at,
        "approved_at": goal.approved_at,
        "created_at": goal.created_at,
    }


@router.get("/thrust-areas")
def get_thrust_areas():
    return THRUST_AREAS


@router.get("/my")
def get_my_goals(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goals = db.query(models.Goal).filter(
        models.Goal.employee_id == current_user.id,
        models.Goal.cycle_year == cycle_year
    ).all()
    return [goal_to_dict(g) for g in goals]


@router.post("/")
def create_goal(
    goal_data: GoalCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["employee", "manager"]:
        raise HTTPException(status_code=403, detail="Only employees can create goals")

    # Count existing non-draft goals
    existing_count = db.query(models.Goal).filter(
        models.Goal.employee_id == current_user.id,
        models.Goal.cycle_year == goal_data.cycle_year
    ).count()

    if existing_count >= 8:
        raise HTTPException(status_code=400, detail="Maximum 8 goals allowed per employee")

    if goal_data.weightage < 10:
        raise HTTPException(status_code=400, detail="Minimum weightage per goal is 10%")

    goal = models.Goal(
        employee_id=current_user.id,
        cycle_year=goal_data.cycle_year,
        thrust_area=goal_data.thrust_area,
        title=goal_data.title,
        description=goal_data.description,
        uom=goal_data.uom,
        target=goal_data.target,
        weightage=goal_data.weightage,
        status="draft"
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal_to_dict(goal)


@router.put("/{goal_id}")
def update_goal(
    goal_id: int,
    goal_data: GoalUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    if goal.is_locked and current_user.role not in ["admin"]:
        raise HTTPException(status_code=403, detail="Goal is locked. Contact admin to unlock.")

    if goal.employee_id != current_user.id and current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Audit log if locked goal is being changed by admin
    if goal.is_locked and current_user.role == "admin":
        for field, value in goal_data.dict(exclude_none=True).items():
            old_val = getattr(goal, field)
            if str(old_val) != str(value):
                log = models.AuditLog(
                    goal_id=goal.id,
                    changed_by=current_user.id,
                    field_changed=field,
                    old_value=str(old_val),
                    new_value=str(value)
                )
                db.add(log)

    for field, value in goal_data.dict(exclude_none=True).items():
        setattr(goal, field, value)

    db.commit()
    db.refresh(goal)
    return goal_to_dict(goal)


@router.delete("/{goal_id}")
def delete_goal(
    goal_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if goal.is_locked:
        raise HTTPException(status_code=403, detail="Cannot delete a locked goal")
    if goal.employee_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(goal)
    db.commit()
    return {"message": "Goal deleted"}


@router.post("/submit")
def submit_goals(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit all draft goals for manager approval"""
    goals = db.query(models.Goal).filter(
        models.Goal.employee_id == current_user.id,
        models.Goal.cycle_year == cycle_year,
        models.Goal.status == "draft"
    ).all()

    if not goals:
        raise HTTPException(status_code=400, detail="No draft goals to submit")

    total_weightage = sum(g.weightage for g in goals)
    if abs(total_weightage - 100) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Total weightage must equal 100%. Current: {total_weightage}%"
        )

    for goal in goals:
        goal.status = "submitted"
        goal.submitted_at = datetime.utcnow()

    db.commit()
    return {"message": f"{len(goals)} goals submitted for approval"}


@router.get("/team")
def get_team_goals(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Manager sees their team's goals"""
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    if current_user.role == "admin":
        goals = db.query(models.Goal).filter(models.Goal.cycle_year == cycle_year).all()
    else:
        team_ids = [u.id for u in db.query(models.User).filter(models.User.manager_id == current_user.id).all()]
        goals = db.query(models.Goal).filter(
            models.Goal.employee_id.in_(team_ids),
            models.Goal.cycle_year == cycle_year
        ).all()

    # Group by employee
    grouped = {}
    for g in goals:
        emp_id = g.employee_id
        if emp_id not in grouped:
            grouped[emp_id] = {
                "employee_id": emp_id,
                "employee_name": g.employee.name,
                "goals": []
            }
        grouped[emp_id]["goals"].append(goal_to_dict(g))

    return list(grouped.values())


@router.post("/{goal_id}/approve")
def approve_goal(
    goal_id: int,
    approval: GoalApproval,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Only managers can approve goals")

    goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    if goal.status != "submitted":
        raise HTTPException(status_code=400, detail="Goal is not in submitted state")

    if approval.action == "approve":
        goal.status = "approved"
        goal.is_locked = True
        goal.approved_at = datetime.utcnow()
        if approval.comment:
            goal.manager_comment = approval.comment
    elif approval.action == "return":
        goal.status = "returned"
        goal.is_locked = False
        goal.manager_comment = approval.comment
    else:
        raise HTTPException(status_code=400, detail="Action must be 'approve' or 'return'")

    db.commit()
    db.refresh(goal)
    return goal_to_dict(goal)


@router.post("/approve-all")
def approve_all_employee_goals(
    employee_id: int,
    cycle_year: int = 2024,
    comment: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    goals = db.query(models.Goal).filter(
        models.Goal.employee_id == employee_id,
        models.Goal.cycle_year == cycle_year,
        models.Goal.status == "submitted"
    ).all()

    for goal in goals:
        goal.status = "approved"
        goal.is_locked = True
        goal.approved_at = datetime.utcnow()
        if comment:
            goal.manager_comment = comment

    db.commit()
    return {"message": f"{len(goals)} goals approved"}


@router.post("/return-all")
def return_all_employee_goals(
    employee_id: int,
    cycle_year: int = 2024,
    comment: str = "",
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    goals = db.query(models.Goal).filter(
        models.Goal.employee_id == employee_id,
        models.Goal.cycle_year == cycle_year,
        models.Goal.status == "submitted"
    ).all()

    for goal in goals:
        goal.status = "returned"
        goal.is_locked = False
        goal.manager_comment = comment

    db.commit()
    return {"message": f"{len(goals)} goals returned for rework"}


@router.post("/shared")
def push_shared_goal(
    shared_data: SharedGoalPush,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Create primary goal (for first employee as primary owner)
    primary_employee_id = shared_data.employee_ids[0]
    primary_goal = models.Goal(
        employee_id=primary_employee_id,
        cycle_year=shared_data.cycle_year,
        thrust_area=shared_data.thrust_area,
        title=shared_data.title,
        description=shared_data.description,
        uom=shared_data.uom,
        target=shared_data.target,
        weightage=10,  # default
        status="draft",
        is_shared=True,
        primary_owner_id=primary_employee_id
    )
    db.add(primary_goal)
    db.flush()

    # Create linked goals for all employees
    for emp_id in shared_data.employee_ids[1:]:
        linked = models.Goal(
            employee_id=emp_id,
            cycle_year=shared_data.cycle_year,
            thrust_area=shared_data.thrust_area,
            title=shared_data.title,
            description=shared_data.description,
            uom=shared_data.uom,
            target=shared_data.target,
            weightage=10,
            status="draft",
            is_shared=True,
            parent_goal_id=primary_goal.id,
            primary_owner_id=primary_employee_id
        )
        db.add(linked)

    db.commit()
    return {"message": f"Shared goal pushed to {len(shared_data.employee_ids)} employees"}


@router.post("/{goal_id}/unlock")
def unlock_goal(
    goal_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can unlock goals")

    goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    log = models.AuditLog(
        goal_id=goal.id,
        changed_by=current_user.id,
        field_changed="is_locked",
        old_value="True",
        new_value="False"
    )
    db.add(log)

    goal.is_locked = False
    goal.status = "returned"
    db.commit()
    return {"message": "Goal unlocked"}
