from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database import get_db
import models
from auth_utils import verify_password, get_password_hash, create_access_token, get_current_user

router = APIRouter()


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: str = "employee"
    department: Optional[str] = None
    manager_id: Optional[int] = None


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    department: Optional[str]
    manager_id: Optional[int]

    class Config:
        from_attributes = True


@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": UserOut.from_orm(user)}


@router.post("/register", response_model=UserOut)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        name=user_data.name,
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        role=user_data.role,
        department=user_data.department,
        manager_id=user_data.manager_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/seed-demo")
def seed_demo(db: Session = Depends(get_db)):
    """Create demo users for all 3 roles"""
    existing = db.query(models.User).filter(models.User.email == "admin@atomquest.com").first()
    if existing:
        return {"message": "Demo users already seeded"}

    # Admin
    admin = models.User(
        name="Admin HR", email="admin@atomquest.com",
        hashed_password=get_password_hash("admin123"),
        role="admin", department="HR"
    )
    db.add(admin)
    db.flush()

    # Manager
    manager = models.User(
        name="Rajesh Kumar", email="manager@atomquest.com",
        hashed_password=get_password_hash("manager123"),
        role="manager", department="Sales", manager_id=admin.id
    )
    db.add(manager)
    db.flush()

    # Employee
    employee = models.User(
        name="Priya Sharma", email="employee@atomquest.com",
        hashed_password=get_password_hash("employee123"),
        role="employee", department="Sales", manager_id=manager.id
    )
    db.add(employee)

    # Seed cycle config
    from datetime import datetime
    cycle = models.CycleConfig(
        cycle_year=2024,
        phase="goal_setting",
        window_open=datetime(2024, 5, 1),
        window_close=datetime(2024, 6, 30),
        created_by=admin.id
    )
    db.add(cycle)

    db.commit()
    return {
        "message": "Demo users created",
        "users": [
            {"role": "admin", "email": "admin@atomquest.com", "password": "admin123"},
            {"role": "manager", "email": "manager@atomquest.com", "password": "manager123"},
            {"role": "employee", "email": "employee@atomquest.com", "password": "employee123"},
        ]
    }


@router.get("/me", response_model=UserOut)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.get("/users")
def get_users(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    return [UserOut.from_orm(u) for u in users]
