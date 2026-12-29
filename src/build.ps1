param([switch]$TestBuild)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $bundle = Join-Path $PSScriptRoot 'bundle.zip'
    if (Test-Path -LiteralPath $bundle) { Remove-Item -LiteralPath $bundle }
    [IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $PSScriptRoot 'payload'), $bundle)
    $zip = [IO.Compression.ZipFile]::Open($bundle, [IO.Compression.ZipArchiveMode]::Update)
    try {
        foreach ($file in Get-ChildItem -LiteralPath web -File) {
            $name = 'web/' + $file.Name
            if ($TestBuild -and $file.Name -eq 'app.js') {
                $stream = $zip.CreateEntry($name).Open()
                $writer = New-Object IO.StreamWriter($stream)
                try {
                    $writer.WriteLine([IO.File]::ReadAllText($file.FullName))
                    $writer.WriteLine([IO.File]::ReadAllText((Resolve-Path '..\verify.js').Path))
                } finally { $writer.Dispose() }
            } else {
                [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$name) | Out-Null
            }
        }
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Resolve-Path '..\LICENSE').Path,'Zhijian-LICENSE.txt') | Out-Null
    } finally { $zip.Dispose() }
    $csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    $extra = @('/out:纸间阅读器.exe')
    if ($TestBuild) { $extra = @('/define:TEST','/out:..\verify.exe') }
    & $csc /nologo /optimize+ /codepage:65001 /target:winexe /platform:x64 /win32icon:book.ico /resource:bundle.zip,bundle /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:System.Web.Extensions.dll /r:payload\Microsoft.Web.WebView2.Core.dll /r:payload\Microsoft.Web.WebView2.WinForms.dll @extra Program.cs
    if ($LASTEXITCODE -ne 0) { throw 'Compilation failed' }
} finally { Pop-Location }

