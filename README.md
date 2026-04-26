# Focus Fit Interval Planner

A local web app for managing short workout sets during your workday.

## Features

- 15 minute countdown timer between sets
- Rotating workout sequence:
  - Pushups (20 reps)
  - Situps (30 reps)
  - Squats (30 reps)
  - Planks (2 minutes)
  - Dips (20 reps)
- 2 sets per exercise rotation
- One-click set completion that restarts the timer
- Sound notification when a new set is due
- Live session progress and completed set log
- End workout action saves totals to History (saved in browser local storage)

## Run Locally

Option 1: Open `index.html` directly in your browser.

Option 2 (recommended): Run a small local server.

From this folder in PowerShell:

```powershell
python -m http.server 5500
```

Then open:

- http://localhost:5500

Option 3 (Bash script):

```bash
chmod +x start.sh
./start.sh
```

You can override the port:

```bash
PORT=8000 ./start.sh
```

Option 4 (Windows PowerShell script):

```powershell
.\start.ps1
```

Custom port in PowerShell:

```powershell
.\start.ps1 -Port 8000
```

## Notes

- History is stored per browser using local storage.
- Clearing browser site data will remove saved history.
- If `.\start.sh` opens in VS Code instead of running, use `.\start.ps1` in PowerShell, or run `bash ./start.sh` from Git Bash/WSL.
