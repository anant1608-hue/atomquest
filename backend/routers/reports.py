from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import csv
import io
from database import get_db
import models
from auth_utils import get_current_user

router = APIRouter()


@router.get("/achievement-report")
def achievement_report(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")

    goals = db.query(models.Goal).filter(
        models.Goal.cycle_year == cycle_year,
        models.Goal.status == "approved"
    ).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Employee", "Department", "Manager",
        "Thrust Area", "Goal Title", "UoM", "Target", "Weightage",
        "Q1 Actual", "Q1 Score", "Q2 Actual", "Q2 Score",
        "Q3 Actual", "Q3 Score", "Q4 Actual", "Q4 Score"
    ])

    for goal in goals:
        emp = goal.employee
        ach_map = {a.quarter: a for a in goal.achievements}

        def get_ach(q):
            a = ach_map.get(q)
            return (a.actual if a else "", a.score if a else "")

        q1 = get_ach("Q1")
        q2 = get_ach("Q2")
        q3 = get_ach("Q3")
        q4 = get_ach("Q4")

        writer.writerow([
            emp.name, emp.department or "",
            emp.manager.name if emp.manager else "",
            goal.thrust_area, goal.title, goal.uom,
            goal.target, f"{goal.weightage}%",
            q1[0], q1[1], q2[0], q2[1],
            q3[0], q3[1], q4[0], q4[1]
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=achievement_report_{cycle_year}.csv"}
    )


@router.get("/summary")
def get_summary(
    cycle_year: int = 2024,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    total_employees = db.query(models.User).filter(models.User.role == "employee").count()
    total_goals = db.query(models.Goal).filter(models.Goal.cycle_year == cycle_year).count()
    approved_goals = db.query(models.Goal).filter(
        models.Goal.cycle_year == cycle_year,
        models.Goal.status == "approved"
    ).count()
    pending_approval = db.query(models.Goal).filter(
        models.Goal.cycle_year == cycle_year,
        models.Goal.status == "submitted"
    ).count()

    return {
        "total_employees": total_employees,
        "total_goals": total_goals,
        "approved_goals": approved_goals,
        "pending_approval": pending_approval,
        "cycle_year": cycle_year,
    }
