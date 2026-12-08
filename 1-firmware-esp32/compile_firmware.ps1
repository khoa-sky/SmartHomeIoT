#requires -Version 5.1
<#
.SYNOPSIS
  Reproducible COMPILE check for the Smart Home ESP32 firmware via arduino-cli.

.DESCRIPTION
  Compiles 1-firmware-esp32/SmartHome_ESP32_WiFi_MQTT with the ESP32 Arduino core.

  Default build compiles the no-secrets.h fallback (safe, no credentials).
  With -TlsProbe it additionally copies the sketch to a temp folder, adds a
  placeholder secrets.h (TLS on, port 8883, fake CA) and compiles that copy.
  This proves the certificate/credential provisioning path builds, without
  ever placing a real secret in the repository.

  This script does NOT flash a board, does NOT open a COM port, does NOT send
  MQTT traffic and does NOT read real credentials.

  Requirements:
    - arduino-cli on PATH or at a known install location (or pass -ArduinoCli).
    - The esp32:esp32 core (default FQBN esp32:esp32:esp32).
    - Libraries: "LiquidCrystal I2C" and "DHT20".

  Exit code 0 = required builds passed, 1 = a build failed or prerequisites missing.

.PARAMETER ArduinoCli
  Full path to arduino-cli.exe. Auto-detected when omitted.

.PARAMETER Fqbn
  Board FQBN. Default: esp32:esp32:esp32 (ESP32 Dev Module / Vietduino N16).

.PARAMETER RepoRoot
  Repository root. Defaults to the parent of this script's folder.

.PARAMETER BuildRoot
  Scratch build directory. Defaults to a folder under the system temp dir.
  Build artifacts are never written inside the repository.

.PARAMETER TlsProbe
  Also compile a temporary TLS-enabled copy (placeholder secrets.h).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\1-firmware-esp32\compile_firmware.ps1 -TlsProbe
#>
param(
  [string]$ArduinoCli = '',
  [string]$Fqbn = 'esp32:esp32:esp32',
  [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot),
  [string]$BuildRoot = '',
  [switch]$TlsProbe
)

$ErrorActionPreference = 'Stop'

function Get-Sha256([string]$path) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $bytes = [System.IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $path))
  return ([System.BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant()
}

function Resolve-ArduinoCli([string]$explicit) {
  $candidates = @()
  if ($explicit) { $candidates += $explicit }
  $cmd = Get-Command arduino-cli -ErrorAction SilentlyContinue
  if ($cmd) { $candidates += $cmd.Source }
  $candidates += (Join-Path $env:ProgramFiles 'Arduino CLI\arduino-cli.exe')
  $candidates += (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\arduino-cli.exe')
  $candidates += (Join-Path $HOME '.local\bin\arduino-cli.exe')
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }
  return $null
}

# Runs compile and returns an OBJECT only (no log via the pipeline, so the
# caller's PASS/FAIL decision cannot be polluted by log output).
function Invoke-Build([string]$cli, [string]$sketchDir, [string]$buildPath) {
  if (Test-Path -LiteralPath $buildPath) { Remove-Item -LiteralPath $buildPath -Recurse -Force }
  # Native stderr (compiler warnings) must not be treated as a terminating error.
  $prevEap = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $output = & $cli compile --fqbn $Fqbn --build-path $buildPath --warnings default $sketchDir 2>&1
  $code = $LASTEXITCODE
  $ErrorActionPreference = $prevEap
  return [pscustomobject]@{
    Ok       = ($code -eq 0)
    ExitCode = $code
    Output   = @($output)
    Sketch   = $sketchDir
    Build    = $buildPath
  }
}

function Show-Build([string]$label, $result) {
  Write-Output ''
  Write-Output ("--- BUILD {0}" -f $label)
  Write-Output ("    sketch : {0}" -f $result.Sketch)
  Write-Output ("    build  : {0}" -f $result.Build)
  foreach ($line in $result.Output) { Write-Output ("    {0}" -f ("$line").TrimEnd()) }
  $sizeLine = @($result.Output | Where-Object { "$_" -match 'Sketch uses' }) | Select-Object -First 1
  $ramLine  = @($result.Output | Where-Object { "$_" -match 'Global variables use' }) | Select-Object -First 1
  if ($sizeLine) { Write-Output ("    {0}" -f ("$sizeLine").Trim()) }
  if ($ramLine)  { Write-Output ("    {0}" -f ("$ramLine").Trim()) }
  Write-Output ("    RESULT : {0} (exit {1})" -f $(if ($result.Ok) { 'PASS' } else { 'FAIL' }), $result.ExitCode)
}

$inoPath     = Join-Path $RepoRoot '1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\SmartHome_ESP32_WiFi_MQTT.ino'
$examplePath = Join-Path $RepoRoot '1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT\secrets.example.h'
$sketchDir   = Join-Path $RepoRoot '1-firmware-esp32\SmartHome_ESP32_WiFi_MQTT'

if (-not (Test-Path -LiteralPath $inoPath)) { throw "Sketch not found: $inoPath" }
if (-not $BuildRoot) { $BuildRoot = Join-Path ([System.IO.Path]::GetTempPath()) 'opencode\fw_compile_stage6' }

Write-Output '=============================================================='
Write-Output ' Smart Home ESP32 firmware - COMPILE check (arduino-cli)'
Write-Output ' (no flash, no COM port, no MQTT traffic, no real credentials)'
Write-Output '=============================================================='
Write-Output ("RepoRoot     : {0}" -f $RepoRoot)
Write-Output ("Firmware SHA : {0}" -f (Get-Sha256 $inoPath))
Write-Output ("Example  SHA : {0}" -f (Get-Sha256 $examplePath))

$cli = Resolve-ArduinoCli $ArduinoCli
if (-not $cli) {
  Write-Output ''
  Write-Output 'COMPILE=FAIL - arduino-cli not found.'
  Write-Output 'Install it (e.g. winget install --id ArduinoSA.CLI --exact) or pass -ArduinoCli <path>.'
  exit 1
}
Write-Output ("arduino-cli  : {0}" -f $cli)
$ver = (& $cli version) -join ' '
Write-Output ("version      : {0}" -f $ver)
$cores = (& $cli core list) -join "`n"
$coreLine = @($cores -split "`n" | Where-Object { $_ -match '^esp32:esp32\s' }) | Select-Object -First 1
Write-Output ("core         : {0}" -f ($coreLine -replace '\s+', ' ').Trim())
Write-Output ("FQBN         : {0}" -f $Fqbn)

if (-not (@($cores -split "`n" | Where-Object { $_ -match '^esp32:esp32\s' }).Count)) {
  Write-Output ''
  Write-Output 'esp32:esp32 core missing. Run: arduino-cli core install esp32:esp32'
  exit 1
}

# ---- 1. Required build: no-secrets.h fallback ----
$plainResult = Invoke-Build $cli $sketchDir (Join-Path $BuildRoot 'plain')
Show-Build 'plaintext fallback (no secrets.h)' $plainResult

# ---- 2. Optional TLS provisioning-path build ----
$tlsResult = $null
if ($TlsProbe) {
  $probeRoot = Join-Path $BuildRoot 'tls_probe'
  $probeSketch = Join-Path $probeRoot 'SmartHome_ESP32_WiFi_MQTT'
  if (Test-Path -LiteralPath $probeRoot) { Remove-Item -LiteralPath $probeRoot -Recurse -Force }
  New-Item -ItemType Directory -Path $probeSketch -Force | Out-Null
  Copy-Item -LiteralPath $inoPath -Destination (Join-Path $probeSketch 'SmartHome_ESP32_WiFi_MQTT.ino') -Force
  $probeSecrets = @'
// TEMPORARY TLS PROBE FILE - generated by compile_firmware.ps1, never committed.
#define SMARTHOME_WIFI_SSID "PROBE_WIFI_2G"
#define SMARTHOME_WIFI_PASSWORD "PROBE_WIFI_PASSWORD"
#define SMARTHOME_MQTT_HOST "broker.probe.invalid"
#define SMARTHOME_MQTT_PORT 8883
#define SMARTHOME_MQTT_USER "probe-device-user"
#define SMARTHOME_MQTT_PASSWORD "PROBE_PLACEHOLDER_NOT_REAL"
#define SMARTHOME_MQTT_USE_TLS true
static const char* SMARTHOME_MQTT_CA_CERT = R"PEM(-----BEGIN CERTIFICATE-----
PROBE_PLACEHOLDER_CERTIFICATE_BODY
-----END CERTIFICATE-----)PEM";
'@
  Set-Content -LiteralPath (Join-Path $probeSketch 'secrets.h') -Value $probeSecrets -Encoding ASCII
  $tlsResult = Invoke-Build $cli $probeSketch (Join-Path $BuildRoot 'tls_probe_build')
  Show-Build 'TLS provisioning path (placeholder secrets.h)' $tlsResult
  Remove-Item -LiteralPath $probeRoot -Recurse -Force -ErrorAction SilentlyContinue
}

# ---- Summary ----
$failed = $false
if (-not $plainResult.Ok) { $failed = $true }
if ($TlsProbe -and (-not $tlsResult -or -not $tlsResult.Ok)) { $failed = $true }

Write-Output ''
Write-Output '=============================================================='
Write-Output ("COMPILE_PLAINTEXT={0}" -f $(if ($plainResult.Ok) { 'PASS' } else { 'FAIL' }))
if ($TlsProbe) {
  Write-Output ("COMPILE_TLS_PROBE={0}" -f $(if ($tlsResult -and $tlsResult.Ok) { 'PASS' } else { 'FAIL' }))
} else {
  Write-Output 'COMPILE_TLS_PROBE=SKIPPED (use -TlsProbe to enable)'
}
Write-Output '=============================================================='

if ($failed) { exit 1 } else { exit 0 }
