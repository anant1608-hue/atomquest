@echo off
echo.
echo  ====================================
echo   AtomQuest - Starting all services
echo  ====================================
echo.
echo  Step 1: Checking Docker is running...
docker info > nul 2>&1
if errorlevel 1 (
    echo  ERROR: Docker Desktop is not running!
    echo  Please open Docker Desktop from your Start menu,
    echo  wait for it to say "Engine running", then run this again.
    pause
    exit /b
)

echo  Docker is running. Good!
echo.
echo  Step 2: Building and starting all services...
echo  (First time takes 3-5 minutes to download. Be patient!)
echo.
docker-compose up --build -d

echo.
echo  ====================================
echo   All services are starting up...
echo  ====================================
echo.
echo  Waiting 15 seconds for everything to be ready...
timeout /t 15 /nobreak > nul

echo.
echo  ====================================
echo   YOUR APP IS READY!
echo  ====================================
echo.
echo  Open your browser and go to:
echo.
echo     http://localhost:3000
echo.
echo  On the login page, click "Seed Demo Users" first,
echo  then log in with:
echo.
echo    Employee : employee@atomquest.com / employee123
echo    Manager  : manager@atomquest.com  / manager123
echo    Admin    : admin@atomquest.com    / admin123
echo.
echo  To STOP the app later, run: stop.bat
echo.
start http://localhost:3000
pause
