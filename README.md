# ⚛ AtomQuest — Goal Setting & Tracking Portal

A full-stack goal management portal built with **React + FastAPI + PostgreSQL** for the AtomQuest Hackathon 1.0.

## Tech Stack

- **Frontend:** React 18 + Vite + Axios
- **Backend:** Python 3.10+ · FastAPI · SQLAlchemy
- **Database:** PostgreSQL 14+
- **Auth:** JWT (python-jose + bcrypt)

---

## Project Structure

```
atomquest/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py          # DB connection
│   ├── models.py            # SQLAlchemy models
│   ├── auth_utils.py        # JWT + password hashing
│   ├── requirements.txt
│   └── routers/
│       ├── auth.py          # Login, register, seed
│       ├── goals.py         # Goal CRUD + approval workflow
│       ├── achievements.py  # Quarterly check-ins + score
│       ├── admin.py         # Cycles, users, audit logs
│       └── reports.py       # CSV export
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── context/AuthContext.jsx
        ├── utils/api.js
        ├── utils/useToast.js
        ├── components/Sidebar.jsx
        └── pages/
            ├── Login.jsx
            ├── MyGoals.jsx
            ├── Achievements.jsx
            ├── TeamGoals.jsx
            ├── TeamCheckins.jsx
            ├── Dashboard.jsx
            └── AdminPages.jsx
```

---

## Prerequisites

Install these before starting:

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.10+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| PostgreSQL | 14+ | https://postgresql.org |
| Git | any | https://git-scm.com |

---

## Setup & Run

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/atomquest.git
cd atomquest
```

### 2. Set up PostgreSQL

```bash
# Start PostgreSQL and create the database
psql -U postgres
CREATE DATABASE atomquest;
\q
```

### 3. Set up the Backend

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env and set your PostgreSQL credentials:
# DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/atomquest

# Run the server
uvicorn main:app --reload --port 8000
```

Backend will be live at: http://localhost:8000  
API docs (Swagger): http://localhost:8000/docs

### 4. Set up the Frontend

Open a **new terminal tab**:

```bash
cd frontend

# Install packages
npm install

# Run dev server
npm run dev
```

Frontend will be live at: http://localhost:3000

### 5. Seed Demo Users

In the browser, go to http://localhost:3000 and click **"🌱 Seed Demo Users"**. This creates:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@atomquest.com | admin123 |
| Manager | manager@atomquest.com | manager123 |
| Employee | employee@atomquest.com | employee123 |

---

## Demo Flow

### As Employee
1. Log in → go to **My Goals**
2. Add 2–3 goals (ensure total weightage = 100%)
3. Click **Submit for Approval**
4. After approval, go to **Achievements** → log actuals per quarter

### As Manager
1. Log in → go to **Team Goals**
2. Review submitted goal sheets
3. Click **Approve All** or **Return** with a comment
4. Go to **Check-ins** → add structured quarterly comments

### As Admin
1. Log in → go to **Dashboard** for org-wide overview
2. **All Goals** → unlock goals, push shared KPI goals
3. **Users** → create new users and set org hierarchy
4. **Cycles** → configure goal-setting / check-in windows
5. **Audit Log** → view all post-lock changes
6. **Reports** → download CSV achievement report

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/login | Get JWT token |
| POST | /auth/seed-demo | Create demo users |
| GET | /goals/my | My goals |
| POST | /goals/ | Create goal |
| POST | /goals/submit | Submit for approval |
| GET | /goals/team | Team goals (manager) |
| POST | /goals/approve-all | Approve all employee goals |
| POST | /goals/shared | Push shared/KPI goal |
| POST | /achievements/ | Log quarterly achievement |
| GET | /achievements/team | Team check-in view |
| GET | /admin/completion-dashboard | Completion heatmap |
| GET | /reports/achievement-report | Download CSV |

Full interactive docs: http://localhost:8000/docs

---

## Score Computation Logic

| UoM | Formula | Example |
|-----|---------|---------|
| `min` (higher is better) | `(Actual / Target) × 100` | Sales Revenue |
| `max` (lower is better) | `(Target / Actual) × 100` | TAT, Cost |
| `timeline` | 100% if on time, -5% per day late | Deadlines |
| `zero` | 100% if actual = 0, else 0% | Safety incidents |

---

## Pushing to GitHub

```bash
cd atomquest
git init
git add .
git commit -m "feat: initial AtomQuest goal portal"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/atomquest.git
git push -u origin main
```
