param(
  [int]$Port = 5500
)

$ErrorActionPreference = "Stop"

$pythonCommand = $null
if (Get-Command python -ErrorAction SilentlyContinue) {
  $pythonCommand = "python"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
  $pythonCommand = "py"
} else {
  Write-Error "Python was not found. Install Python 3 to run the local server."
  exit 1
}

$appUrl = "http://localhost:$Port"
Write-Host "Starting Focus Fit Interval Planner on $appUrl"

Start-Process $appUrl | Out-Null

if ($pythonCommand -eq "py") {
  & py -m http.server $Port
} else {
  & python -m http.server $Port
}
