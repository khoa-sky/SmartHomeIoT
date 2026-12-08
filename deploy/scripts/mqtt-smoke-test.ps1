# Bring up only the Mosquitto service and run the TLS/ACL probe matrix against
# it from Windows. No ESP32 hardware and no public broker are involved.
#
# Usage: powershell -ExecutionPolicy Bypass -File deploy/scripts/mqtt-smoke-test.ps1
param(
    [string]$EnvFile = "",
    [string]$ComposeFile = ""
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$deployDir = Split-Path -Parent $scriptDir
if (-not $EnvFile)     { $EnvFile = Join-Path $deployDir ".env" }
if (-not $ComposeFile) { $ComposeFile = Join-Path $deployDir "compose.yml" }
$probe = Join-Path $scriptDir "mqtt-probe.sh"

function Die([string]$msg) { Write-Error "ERROR: $msg"; exit 1 }
if (-not (Test-Path $EnvFile)) { Die "missing $EnvFile" }
if (-not (Test-Path $probe)) { Die "missing $probe" }

$envMap = @{}
Get-Content -LiteralPath $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) { return }
    $i = $line.IndexOf("=")
    if ($i -lt 1) { return }
    $k = $line.Substring(0, $i).Trim()
    $v = $line.Substring($i + 1).Trim()
    if ($v.Length -ge 2) {
        $first = $v[0]; $last = $v[$v.Length - 1]
        if (($first -eq '"' -and $last -eq '"') -or ($first -eq "'" -and $last -eq "'")) {
            $v = $v.Substring(1, $v.Length - 2)
        }
    }
    $envMap[$k] = $v
}
foreach ($n in @("MQTT_BACKEND_USER","MQTT_BACKEND_PASSWORD","MQTT_DEVICE_USER","MQTT_DEVICE_PASSWORD","MQTT_TELEMETRY_TOPIC","MQTT_COMMAND_TOPIC")) {
    if (-not $envMap.ContainsKey($n) -or -not $envMap[$n]) { Die "$n not set in $EnvFile" }
}

function DC { & docker compose --env-file $EnvFile -f $ComposeFile @args; return $LASTEXITCODE }

Write-Host "[smoke] starting mosquitto"
DC up -d --force-recreate mosquitto | Out-Null
if ($LASTEXITCODE -ne 0) { Die "docker compose up failed" }

Write-Host "[smoke] waiting for broker"
$ready = $false
for ($i = 0; $i -lt 20; $i++) {
    & docker compose --env-file $EnvFile -f $ComposeFile exec -T `
        -e "BU=$($envMap['MQTT_BACKEND_USER'])" -e "BP=$($envMap['MQTT_BACKEND_PASSWORD'])" -e "CMD=$($envMap['MQTT_COMMAND_TOPIC'])" `
        mosquitto sh -c 'mosquitto_pub -h localhost -p 8883 --cafile /mosquitto/certs/ca.crt -u "$BU" -P "$BP" -t "$CMD" -m ready >/dev/null 2>&1' | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Seconds 1
}
if (-not $ready) {
    & docker compose --env-file $EnvFile -f $ComposeFile logs --tail 50 mosquitto
    Die "broker did not become ready"
}

# Copy the POSIX probe script into the broker container and run it there.
$cid = (& docker compose --env-file $EnvFile -f $ComposeFile ps -q mosquitto).Trim()
if (-not $cid) { Die "mosquitto container not found" }
& docker cp $probe "${cid}:/tmp/mqtt-probe.sh"
if ($LASTEXITCODE -ne 0) { Die "failed to copy probe into container" }
& docker compose --env-file $EnvFile -f $ComposeFile exec -T `
    -e "BU=$($envMap['MQTT_BACKEND_USER'])" -e "BP=$($envMap['MQTT_BACKEND_PASSWORD'])" `
    -e "DU=$($envMap['MQTT_DEVICE_USER'])" -e "DP=$($envMap['MQTT_DEVICE_PASSWORD'])" `
    -e "TEL=$($envMap['MQTT_TELEMETRY_TOPIC'])" -e "CMD=$($envMap['MQTT_COMMAND_TOPIC'])" `
    mosquitto sh /tmp/mqtt-probe.sh
exit $LASTEXITCODE
