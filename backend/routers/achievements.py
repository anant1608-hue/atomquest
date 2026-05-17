from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from database import get_db
import models
from auth_utils import get_current_user

router = APIRouter()


def compute_score(uom: str, target: float, actual: float, completion_date=None, deadline=None) -> float:
    if actual is None or target is None or target == 0:
        return 0.0

    if uom == "min":  # Higher is better (e.g., Sales Revenue)
        return min((actual / target) * 100, 150)  # cap at 150%
    elif uom == "max":  # Lower is better (e.g., TAT, Cost)
        return min((target / actual) * 100, 150)
    elif uom == "timeline":
        if completion_date and deadline:
            if completion_date <= deadline:
                return 100.0
            else:
                days_late = (completion_date - deadline).days
                return max(0, 100 - (days_late * 5))
        return 0.0
    elif uom == "zero":
        return 100.0 if actual == 0 else 0.0
    return 0.0


class AchievementCreate(BaseModel):
    goal_id: int
    quarter: str
    cycle_year: int = 2024
    actual: Optional[float] = None
    progress_status: str = "not_started"
    completion_date: Optional[datetime] = None


class CheckinCommentCreate(BaseModel):
    achievement_id: int
    comment: str


@router.post("/")
def log_achievement(
    data: AchievementCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = db.query(models.Goal).filter(models.Goal.id == data.goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    if goal.employee_id != current_user.id and current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    if goal.status != "approved":
        raise HTTPException(status_code=400, detail="Can only log achievements for approved goals")

    # Compute score
    score = compute_score(goal.uom, goal.target, data.actual, data.completion_date)

    # Check if achievement already exists for this quarter
    existing = db.query(models.Achievement).filter(
        models.Achievement.goal_id == data.goal_id,
        models.Achievement.quarter == data.quarter,
        models.Achievement.cycle_year == data.cycle_year
    ).first()

    if existing:
        existing.actual = data.actual
        existing.progress_status = data.progress_status
        existing.completion_date = data.completion_date
        existing.score = score
        db.commit()
        achievement = existing
    else:
        achievement = models.Achievement(
            goal_id=data.goal_id,
            quarter=data.quarter,
            cycle_year=data.cycle_year,
            actual=data.actual,
            progress_status=data.progress_status,
            completion_date=data.completion_date,
            score=score
        )
        db.add(achievement)
        db.commit()
        db.refresh(achievement)

    # Sync to linked shared goals
    if goal.is_shared and not goal.parent_goal_id:
        linked_goals = db.query(models.Goal).filter(
            models.Goal.parent_goal_id == goal.id
        ).all()
        for linked in linked_goals:
            linked_ach = db.query(models.Achievement).filter(
                models.Achievement.goal_id == linked.id,
                models.Achievement.quarter == data.quarter,
                models.Achievement.cycle_year == data.cycle_year
            ).first()
            if linked_ach:
                linked_ach.actual = data.actual
                linked_ach.score = score
            else:
                db.add(models.Achievement(
                    goal_id=linked.id,
                    quarter=data.quarter,
                    cycle_year=data.cycle_year,
                    actual=data.actual,
                    progress_status=data.progress_status,
                    score=score
                ))
        db.commit()

    return {
        "id": achievement.id,
        "goal_id": achievement.goal_id,
        "quarter": achievement.quarter,
        "actual": achievement.actual,
        "progress_status": achievement.progress_status,
        "score": achievement.score,
        "updated_at": achievement.updated_at
    }


@router.get("/my")
def get_my_achievements(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goals = db.query(models.Goal).filter(
        models.Goal.employee_id == current_user.id,
        models.Goal.cycle_year == cycle_year
    ).all()

    result = []
    for goal in goals:
        achievements = db.query(models.Achievement).filter(
            models.Achievement.goal_id == goal.id
        ).all()
        result.append({
            "goal_id": goal.id,
            "goal_title": goal.title,
            "uom": goal.uom,
            "target": goal.target,
            "weightage": goal.weightage,
            "achievements": [
                {
                    "id": a.id,
                    "quarter": a.quarter,
                    "actual": a.actual,
                    "progress_status": a.progress_status,
                    "score": a.score,
                }
                for a in achievements
            ]
        })
    return result


@router.get("/team")
def get_team_achievements(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    if current_user.role == "admin":
        employees = db.query(models.User).filter(models.User.role == "employee").all()
    else:
        employees = db.query(models.User).filter(models.User.manager_id == current_user.id).all()

    result = []
    for emp in employees:
        goals = db.query(models.Goal).filter(
            models.Goal.employee_id == emp.id,
            models.Goal.cycle_year == cycle_year,
            models.Goal.status == "approved"
        ).all()

        emp_data = {"employee_id": emp.id, "employee_name": emp.name, "goals": []}
        for goal in goals:
            achievements = db.query(models.Achievement).filter(
                models.Achievement.goal_id == goal.id
            ).all()
            emp_data["goals"].append({
                "goal_id": goal.id,
                "goal_title": goal.title,
                "uom": goal.uom,
                "target": goal.target,
                "weightage": goal.weightage,
                "achievements": [
                    {
                        "id": a.id,
                        "quarter": a.quarter,
                        "actual": a.actual,
                        "progress_status": a.progress_status,
                        "score": a.score,
                        "comments": [
                            {"manager": c.manager.name, "comment": c.comment, "created_at": c.created_at}
                            for c in a.checkin_comments
                        ]
                    }
                    for a in achievements
                ]
            })
        result.append(emp_data)
    return result


@router.post("/checkin-comment")
def add_checkin_comment(
    data: CheckinCommentCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["manager", "admin"]:
        raise HTTPException(status_code=403, detail="Only managers can add check-in comments")

    achievement = db.query(models.Achievement).filter(models.Achievement.id == data.achievement_id).first()
    if not achievement:
        raise HTTPException(status_code=404, detail="Achievement not found")

    comment = models.CheckinComment(
        achievement_id=data.achievement_id,
        manager_id=current_user.id,
        comment=data.comment
    )
    db.add(comment)
    db.commit()
    return {"message": "Comment added"}
