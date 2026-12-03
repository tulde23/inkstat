# Stops whatever holds Metro's port (8081 by default), but only if it is Expo's dev server.
# An old Metro left running keeps serving old code to the app; see AGENTS.md.
#   ./scripts/free-metro-port.ps1 [-Port 8081]
param([int]$Port = 8081)

$owner = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1 -ExpandProperty OwningProcess
if (-not $owner) {
  Write-Output "Port $Port is free."
  exit 0
}
$proc = Get-CimInstance Win32_Process -Filter "ProcessId=$owner"
if (-not $proc) {
  # Windows can list a port for a moment after its process has exited.
  Write-Output "Port $Port is being released (process $owner has exited)."
  exit 0
}
$cmd = $proc.CommandLine
if ($cmd -match 'expo.+start') {
  Stop-Process -Id $owner -Force
  Write-Output "Stopped the old Metro (process $owner) on port $Port."
} else {
  Write-Output "Port $Port is held by something else, left running: $cmd"
  exit 1
}
