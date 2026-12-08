#requires -Version 5.1
<#
.SYNOPSIS
  Reproducible STATIC contract check for the Smart Home ESP32 firmware.

.DESCRIPTION
  Compares 1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT/SmartHome_ESP32_WiFi_MQTT.ino
  and secrets.example.h against docs/MQTT_API_CONTRACT.md.

  This script never touches hardware, never opens an MQTT connection and never
  reads real credentials. It only parses text. It is safe to run in CI or on a
  clean checkout.

  It verifies:
    - the telemetry topic and the command topic,
    - exactly 15 telemetry JSON keys, matching the contract names,
    - all 5 command groups and every contract "value" token,
    - the TLS / credential provisioning path (WiFiClientSecure, CA cert, NTP
      time gate, guarded secrets.h include, 8883 example port),
    - that secrets.h is absent from the checkout and ignored by Git,
    - that no IPv4 literal or obvious real secret is committed.

  Exit code 0 = all checks passed, 1 = at least one check failed.

.PARAMETER RepoRoot
  Repository root. Defaults to the parent of this script's folder.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\1-firmware-esp32\verify_firmware_contract.ps1
#>
param(
  [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Stop'
$script:failures = 0
$script:checks   = 0

function Check {
  param([string]$Name, [bool]$Ok, [string]$Detail = '')
  $script:checks++
  if ($Ok) {
    Write-Output ("PASS  {0}{1}" -f $Name, $(if ($Detail) { "  -> $Detail" } else { '' }))
  } else {
    $script:failures++
    Write-Output ("FAIL  {0}{1}" -f $Name, $(if ($Detail) { "  -> $Detail" } else { '' }))
  }
}

function Read-Text([string]$path) {
  if (-not (Test-Path -LiteralPath $path)) { throw "Missing file: $path" }
  return [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $path))
}

function Get-Sha256([string]$path) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $bytes = [System.IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $path))
  return ([System.BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant()
}

# ---- Frozen contract (docs/MQTT_API_CONTRACT.md, sections 1-3, 7) ----
$TELEMETRY_KEYS = @(
  'temp','hum','soil','flame','fireAlert','pir','pirLocked','rain',
  'servoAngle','servoMode','lightOn','redLedOn','pumpOn','pumpLocked','pumpCount'
)
$TELEMETRY_TOPIC = 'smarthome/khoa2026/telemetry'
$COMMAND_TOPIC   = 'smarthome/khoa2026/command'
$COMMANDS = [ordered]@{
  'LIGHT'      = @('ON','OFF','TOGGLE')
  'PIR_LOCK'   = @('LOCK','UNLOCK','TOGGLE')
  'SERVO'      = @('AUTO','OUT','IN')
  'PUMP'       = @('START','STOP','UNLOCK')
  'ALARM_TEST' = @('ON','OFF')
}

$inoPath       = Join-Path $RepoRoot '1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\SmartHome_ESP32_WiFi_MQTT.ino'
$examplePath   = Join-Path $RepoRoot '1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\secrets.example.h'
$secretsPath   = Join-Path $RepoRoot '1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\secrets.h'
$contractPath  = Join-Path $RepoRoot 'docs\MQTT_API_CONTRACT.md'
$gitignorePath = Join-Path $RepoRoot '.gitignore'

Write-Output '=============================================================='
Write-Output ' Smart Home ESP32 firmware - STATIC MQTT/TLS contract check'
Write-Output ' (no hardware, no broker, no real credentials)'
Write-Output '=============================================================='
Write-Output ("RepoRoot : {0}" -f $RepoRoot)
Write-Output ("Firmware : {0}" -f (Get-Sha256 $inoPath))
Write-Output ("Example  : {0}" -f (Get-Sha256 $examplePath))
Write-Output ''

$ino      = Read-Text $inoPath
$example  = Read-Text $examplePath
$contract = Read-Text $contractPath

# ---------- 1. Topics ----------
Check "Telemetry topic literal '$TELEMETRY_TOPIC'" ($ino.Contains($TELEMETRY_TOPIC))
Check "Command topic literal '$COMMAND_TOPIC'"     ($ino.Contains($COMMAND_TOPIC))
Check "Contract doc mentions telemetry topic"      ($contract.Contains($TELEMETRY_TOPIC))
Check "Contract doc mentions command topic"        ($contract.Contains($COMMAND_TOPIC))

# ---------- 2. Telemetry keys (exactly 15, matching contract) ----------
$telBody = [regex]::Match($ino, 'void guiTelemetryMqtt\(\)(?s)(.*?)(?=\r?\nvoid )').Groups[1].Value
Check 'guiTelemetryMqtt() body found' ([bool]$telBody)
$fwKeys = @([regex]::Matches($telBody, '\\"([A-Za-z]+)\\":') | ForEach-Object { $_.Groups[1].Value })
Check 'Telemetry key count is exactly 15' ($fwKeys.Count -eq 15) ("found $($fwKeys.Count): $($fwKeys -join ',')")
$missingKeys = @($TELEMETRY_KEYS | Where-Object { $fwKeys -notcontains $_ })
$extraKeys   = @($fwKeys | Where-Object { $TELEMETRY_KEYS -notcontains $_ })
Check 'No missing telemetry keys' ($missingKeys.Count -eq 0) ($missingKeys -join ',')
Check 'No extra telemetry keys'   ($extraKeys.Count -eq 0)   ($extraKeys -join ',')
$contractKeysMissing = @($TELEMETRY_KEYS | Where-Object { -not $contract.Contains('"' + $_ + '"') })
Check 'All telemetry keys documented in contract' ($contractKeysMissing.Count -eq 0) ($contractKeysMissing -join ',')

# ---------- 3. Command groups and values ----------
$cmdBody = [regex]::Match($ino, 'void xuLyLenhMqtt\(const String& json\)(?s)(.*?)(?=\r?\nvoid )').Groups[1].Value
Check 'xuLyLenhMqtt() body found' ([bool]$cmdBody)
foreach ($cmd in $COMMANDS.Keys) {
  $cmdToken = '\\"' + [regex]::Escape($cmd) + '\\"'
  Check "Command group '$cmd' handled" ([bool]($cmdBody -match $cmdToken))
  Check "Contract documents command '$cmd'" ($contract.Contains('"' + $cmd + '"'))
  foreach ($val in $COMMANDS[$cmd]) {
    $valToken = '\\"' + [regex]::Escape($val) + '\\"'
    Check "  value '$cmd'/'$val' handled" ([bool]($cmdBody -match $valToken))
  }
}

# ---------- 4. TLS / credential provisioning path ----------
Check 'Includes WiFiClientSecure.h'                  ($ino.Contains('#include <WiFiClientSecure.h>'))
Check 'TLS switch macro SMARTHOME_MQTT_USE_TLS'      ($ino.Contains('SMARTHOME_MQTT_USE_TLS'))
Check 'CA cert macro SMARTHOME_MQTT_CA_CERT'         ($ino.Contains('SMARTHOME_MQTT_CA_CERT'))
Check 'Calls secureClient.setCACert(...)'            ($ino.Contains('setCACert'))
Check 'Uses secureClient.connect(...)'               ($ino.Contains('secureClient.connect'))
Check 'NTP configTime(...) for TLS clock'            ($ino.Contains('configTime'))
Check 'Gate on valid time + non-empty CA'            ([bool]($ino -match 'time\(nullptr\)'))
Check 'Guarded optional secrets.h include'           ([bool]($ino -match '#if __has_include\("secrets\.h"\)'))
Check 'TLS requires user/password'                   ([bool]($ino -match 'MQTT_USE_TLS\s*&&\s*!hasCredentials'))

Check 'secrets.example.h exists'                     (Test-Path -LiteralPath $examplePath)
Check 'Example enables TLS (USE_TLS true)'           ([bool]($example -match 'SMARTHOME_MQTT_USE_TLS\s+true'))
Check 'Example uses TLS port 8883'                   ([bool]($example -match 'SMARTHOME_MQTT_PORT\s+8883'))
Check 'Example has CA PEM macro'                     ([bool]($example -match 'SMARTHOME_MQTT_CA_CERT'))
Check 'Example has device username/password'         (($example -match 'SMARTHOME_MQTT_USER') -and ($example -match 'SMARTHOME_MQTT_PASSWORD'))
Check 'Example uses placeholders (no real secret)'   ([bool](($example -match 'CHANGE_ME') -or ($example -match 'YOUR_')))

# ---------- 5. Secret hygiene ----------
Check 'secrets.h is NOT committed in checkout' (-not (Test-Path -LiteralPath $secretsPath))
if (Test-Path -LiteralPath $gitignorePath) {
  $gi = Read-Text $gitignorePath
  Check '.gitignore ignores firmware secrets.h' ([bool]($gi -match 'SmartHome_ESP32_WiFi_MQTT/secrets\.h'))
} else {
  Check '.gitignore present' $false
}

$ipRegex = '\b\d{1,3}(\.\d{1,3}){3}\b'
$inoIps      = @([regex]::Matches($ino, $ipRegex) | ForEach-Object { $_.Value })
$exampleIps  = @([regex]::Matches($example, $ipRegex) | ForEach-Object { $_.Value })
Check 'No IPv4 literal in firmware' ($inoIps.Count -eq 0)     ($inoIps -join ',')
Check 'No IPv4 literal in secrets.example.h' ($exampleIps.Count -eq 0) ($exampleIps -join ',')

# ---------- Summary ----------
Write-Output ''
Write-Output '=============================================================='
if ($script:failures -eq 0) {
  Write-Output ("STATIC_CONTRACT_CHECK=PASS  ({0} checks)" -f $script:checks)
  Write-Output '=============================================================='
  exit 0
} else {
  Write-Output ("STATIC_CONTRACT_CHECK=FAIL  ({0} failed / {1} checks)" -f $script:failures, $script:checks)
  Write-Output '=============================================================='
  exit 1
}
