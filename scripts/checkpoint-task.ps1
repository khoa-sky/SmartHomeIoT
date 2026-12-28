param([ValidateSet('Install','Status','Run','Remove')][string]$Action='Status')
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$name = 'SmartHomeIoT-Checkpoint-' + [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$marker = "SmartHomeIoT local checkpoint | $root"
$existing = Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue
if ($existing -and $existing.Description -ne $marker) { throw 'Task belongs to a different checkout.' }
if ($Action -eq 'Remove') {
    if ($existing) { Unregister-ScheduledTask -TaskName $name -TaskPath '\' -Confirm:$false }
    return
}
if ($Action -eq 'Install') {
    $python = (Get-Command python.exe -CommandType Application | Select-Object -First 1).Source
    $pythonw = Join-Path (Split-Path $python) 'pythonw.exe'
    if (!(Test-Path -LiteralPath $pythonw)) { throw 'Install Python 3.10+ including pythonw.exe.' }
    $dir = Join-Path $env:LOCALAPPDATA 'SmartHomeIoT\checkpoint'
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $copy = Join-Path $dir 'checkpoint.py'
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'checkpoint.py') -Destination $copy -Force
    $argsText = '-I -B "' + $copy + '" --root "' + $root + '" scan'
    $job = New-ScheduledTaskAction -Execute $pythonw -Argument $argsText -WorkingDirectory $dir
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 4)
    $principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
    Register-ScheduledTask -TaskName $name -TaskPath '\' -Description $marker -Action $job -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
} elseif (!$existing) { throw 'Task not installed.' }
if ($Action -in 'Install','Run') {
    Start-ScheduledTask -TaskName $name -TaskPath '\'
    Start-Sleep -Seconds 3
}
Get-ScheduledTaskInfo -TaskName $name -TaskPath '\' | Select-Object LastRunTime,LastTaskResult,NextRunTime
