# AtomQuest — How to Run (Windows, Beginner Guide)

## You only need to install 2 things:

### 1. VS Code (code editor)
- Go to: https://code.visualstudio.com
- Download and install it

### 2. Docker Desktop (runs the app automatically)
- Go to: https://docker.com/products/docker-desktop
- Download and install it
- RESTART your computer after installing
- Open Docker Desktop from Start menu, wait for "Engine running" (green dot)

---

## How to run the app:

1. Download this entire `atomquest` folder to your Desktop
2. Open the folder
3. Double-click `start.bat`
4. Wait 3–5 minutes (first time only — it's downloading stuff)
5. Your browser will open automatically at http://localhost:3000
6. Click **"Seed Demo Users"** on the login page
7. Log in!

---

## Login details (after seeding):

| Role     | Email                      | Password    |
|----------|----------------------------|-------------|
| Employee | employee@atomquest.com     | employee123 |
| Manager  | manager@atomquest.com      | manager123  |
| Admin    | admin@atomquest.com        | admin123    |

---

## To stop the app:
Double-click `stop.bat`

## To start again next time:
Double-click `start.bat` (much faster after first time)

---

## Something went wrong?

- Make sure Docker Desktop shows **"Engine running"** (green dot at bottom left)
- Make sure you're inside the `atomquest` folder when you double-click start.bat
- Try running `stop.bat` first, then `start.bat` again
