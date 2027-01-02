$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
docker info | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop first.' }
if (-not (Test-Path .env)) {
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $config = Get-Content .env.example | ForEach-Object {
            if ($_ -match '^(DB_PASSWORD|JWT_SECRET|DEMO_PASSWORD|ADMIN_PASSWORD)=$') {
                $bytes = New-Object byte[] 32
                $rng.GetBytes($bytes)
                $_ + ([BitConverter]::ToString($bytes)).Replace('-', '')
            } else { $_ }
        }
        $config | Set-Content -Encoding ascii .env
    } finally { $rng.Dispose() }
}
docker compose up --build -d
if ($LASTEXITCODE -ne 0) { throw 'Build failed. Check Docker Desktop and disk space.' }
Write-Host 'Open http://localhost:8088 after Spring Boot starts. Check docker compose logs -f backend for details.'
