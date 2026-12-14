$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force ..\outputs | Out-Null
& .\build3.ps1
if($LASTEXITCODE){throw "Compiler error"}
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$flags=@('/nologo','/target:winexe','/platform:x64','/optimize+','/win32icon:Daymark.ico','/r:Microsoft.CSharp.dll','/resource:DailyMark.html,DailyMark.html','/resource:..\outputs\DailyMark.exe,DailyMark.exe')
& $csc @flags /out:..\outputs\DailyMark-Setup.exe Setup.cs
if($LASTEXITCODE){throw "Setup error"}
& $csc @flags /out:TestSetup.exe /define:TEST Setup.cs
if($LASTEXITCODE){throw "Setup test build failed"}
$p=Start-Process "$PSScriptRoot\TestSetup.exe" -WindowStyle Hidden -PassThru
if(!$p.WaitForExit(9000) -or $p.ExitCode){throw "Install test failed"}
foreach($f in 'DailyMark.exe','DailyMark.html'){
 $src=if($f -eq 'DailyMark.exe'){"..\outputs\$f"}else{$f}
 if((Get-FileHash $src).Hash -ne (Get-FileHash "TestSetup\$f").Hash){throw 'Setup integrity failed'}
}
Copy-Item DailyMark.html ..\outputs\DailyMark.html

Get-ChildItem ..\outputs\DailyMark* | Select-Object Name,Length

