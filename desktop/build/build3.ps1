param([switch]$TestApp)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$bin='C:\Program Files\Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin'
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$flags=@('/nologo','/target:winexe','/platform:x64','/optimize+','/win32icon:Daymark.ico','/r:System.Security.dll','/resource:DailyMark.html,Daymark.html',"/r:$bin\Microsoft.Web.WebView2.Core.dll","/r:$bin\Microsoft.Web.WebView2.WinForms.dll")
if ($TestApp) {$flags+='/define:TEST';$flags+='/out:DailyTest.exe'}else{$flags+='/out:..\outputs\DailyMark.exe'}
& $csc @flags DailyMark.cs
if ($LASTEXITCODE -ne 0) {exit 1}
if($TestApp){
    Set-Content check.log -Value "Testing" -Encoding utf8
    $p=Start-Process -FilePath "$PSScriptRoot\DailyTest.exe" -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru
    if (!$p.WaitForExit(25000)){Write-Output "Timeout $($p.Id)"}
    Get-Content check.log
}
