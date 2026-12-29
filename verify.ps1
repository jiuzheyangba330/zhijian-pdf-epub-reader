$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($file in 'report.json','error.log') {
        if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
    }
    & .\src\build.ps1 -TestBuild
    $p = Start-Process -FilePath (Resolve-Path 'verify.exe').Path -WindowStyle Hidden -PassThru
    if (!$p.WaitForExit(85000)) { throw 'Test process timed out' }
    if (Test-Path -LiteralPath error.log) { throw (Get-Content -Raw -Encoding UTF8 error.log) }
    $report = Get-Content -Raw -Encoding UTF8 report.json | ConvertFrom-Json
    if ($report[-1] -ne 'PASS') { throw ($report | ConvertTo-Json -Compress) }
    Write-Output ("PASS - {0} checks" -f ($report.Count - 1))
} finally { Pop-Location }
