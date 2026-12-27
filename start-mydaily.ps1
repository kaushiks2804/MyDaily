# Starts MyDaily Backend (Spring Boot) and Frontend (Vite) in two PowerShell windows
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $root ".env"

if (-not (Test-Path $envFile)) {
  Write-Error "Missing .env file at $envFile. Copy .env.example to .env and set DB_PASSWORD and JWT_SECRET."
  exit 1
}

$mvn = Join-Path $env:USERPROFILE ".m2\wrapper\dists\apache-maven-3.10.3\d66aee2d13b8f80518bd21ac0daccd459804803d5c5d2675c6e0e074099fd28b\bin\mvn.cmd"
if (-not (Test-Path $mvn)) {
  $mvn = "mvn"
}

$backendCmd = @"
Set-Location '$root\backend'
Get-Content '$envFile' | ForEach-Object {
  if (`$_ -match '^\s*([^#=]+)=(.*)$') {
    [Environment]::SetEnvironmentVariable(`$Matches[1].Trim(), `$Matches[2], 'Process')
  }
}
Write-Host 'Starting MyDaily Backend on http://localhost:8080 ...' -ForegroundColor Green
& '$mvn' spring-boot:run
"@

$frontendCmd = @"
Set-Location '$root\frontend'
Write-Host 'Starting MyDaily Frontend on http://localhost:5173 ...' -ForegroundColor Green
npm.cmd run dev
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCmd
Write-Host "MyDaily backend and frontend are starting. Open http://localhost:5173 once ready." -ForegroundColor Green
