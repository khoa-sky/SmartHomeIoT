# Generate the Mosquitto TLS material, password file and rendered ACL for the
# SmartHomeIoT private broker on Windows (uses Docker for openssl and
# mosquitto_passwd, so no local OpenSSL install is required).
#
# Output goes to deploy/mosquitto/generated/ which is git-ignored.
# Run the Linux setup-mosquitto.sh on the VPS for stricter file ownership.
#
# Usage: powershell -ExecutionPolicy Bypass -File deploy/scripts/setup-mosquitto.ps1
param(
    [string]$EnvFile = "",
    [string]$OutDir  = ""
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$deployDir = Split-Path -Parent $scriptDir
if (-not $EnvFile) { $EnvFile = Join-Path $deployDir ".env" }
if (-not $OutDir)  { $OutDir  = Join-Path $deployDir "mosquitto/generated" }
$aclTemplate = Join-Path $deployDir "mosquitto/acl.template"

function Die([string]$msg) { Write-Error "ERROR: $msg"; exit 1 }

if (-not (Test-Path $EnvFile)) { Die "missing env file: $EnvFile (copy deploy/.env.example to deploy/.env)" }
if (-not (Test-Path $aclTemplate)) { Die "missing ACL template: $aclTemplate" }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Die "docker not found" }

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

function Get-Required([string]$name) {
    if (-not $envMap.ContainsKey($name) -or [string]::IsNullOrWhiteSpace($envMap[$name])) {
        Die "Set $name in $EnvFile"
    }
    return $envMap[$name]
}

$mqttHost    = Get-Required "MQTT_HOST"
$backendUser = Get-Required "MQTT_BACKEND_USER"
$backendPass = Get-Required "MQTT_BACKEND_PASSWORD"
$deviceUser  = Get-Required "MQTT_DEVICE_USER"
$devicePass  = Get-Required "MQTT_DEVICE_PASSWORD"
$telemetry   = Get-Required "MQTT_TELEMETRY_TOPIC"
$command     = Get-Required "MQTT_COMMAND_TOPIC"
$internalHost = if ($envMap.ContainsKey("MQTT_INTERNAL_HOST") -and $envMap["MQTT_INTERNAL_HOST"]) { $envMap["MQTT_INTERNAL_HOST"] } else { "mosquitto" }

if ($mqttHost -match "example\.com$" -or $mqttHost -match "REPLACE") { Die "MQTT_HOST ($mqttHost) is still a placeholder; set your real hostname." }
if (($backendPass + $devicePass) -match "REPLACE") { Die "passwords still contain REPLACE_*; set real random values first." }
if ($backendPass.Length -lt 12 -or $devicePass.Length -lt 12) { Die "MQTT passwords must be at least 12 characters." }
if ($backendUser -eq $deviceUser) { Die "backend and device must use different accounts." }
if (($telemetry + $command) -match "YOUR_PRIVATE_ID|REPLACE") { Die "MQTT topics still contain placeholders; set private topics first." }
if ($telemetry -eq $command) { Die "MQTT_TELEMETRY_TOPIC and MQTT_COMMAND_TOPIC must be distinct." }
if ($telemetry -match '[+#\s]' -or $command -match '[+#\s]') { Die "MQTT ACLs require literal topics without whitespace or wildcards." }

$certsDir = Join-Path $OutDir "certs"
New-Item -ItemType Directory -Force -Path $certsDir | Out-Null
if ((Test-Path (Join-Path $certsDir 'ca.crt') -PathType Leaf) -xor (Test-Path (Join-Path $certsDir 'ca.key') -PathType Leaf)) {
    Die "Incomplete CA pair; recover the missing CA file before issuing certificates."
}

# --- 1-2. CA + server certificate, generated inside an Alpine container ----
Write-Host "[setup] issuing CA/server certificates for $mqttHost (SAN also: $internalHost, localhost, 127.0.0.1)"
$genScript = @'
#!/bin/sh
set -eu
apk add --no-cache openssl >/dev/null 2>&1
cd /certs
if [ ! -f ca.crt ] || [ ! -f ca.key ]; then
  echo "[setup] generating private root CA"
  openssl genrsa -out ca.key 4096
  openssl req -x509 -new -key ca.key -sha256 -days 3650 \
    -subj "/CN=SmartHomeIoT MQTT Root CA" \
    -addext "basicConstraints=critical,CA:TRUE" \
    -addext "keyUsage=critical,keyCertSign,cRLSign" \
    -addext "subjectKeyIdentifier=hash" \
    -out ca.crt
else
  echo "[setup] reusing existing root CA"
fi
openssl genrsa -out server.key 2048
openssl req -new -key server.key -subj "/CN=$MQTT_HOST" -out server.csr
cat > server.ext <<EOF
basicConstraints=CA:FALSE
authorityKeyIdentifier=keyid,issuer
subjectAltName=DNS:$MQTT_HOST,DNS:$MQTT_INTERNAL_HOST,DNS:localhost,IP:127.0.0.1
keyUsage=digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
EOF
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 825 -sha256 -extfile server.ext -out server.crt
rm -f server.csr server.ext
chmod 644 ca.crt server.crt server.key
chmod 600 ca.key
'@
$genScript = $genScript -replace "`r`n", "`n"
$genPath = Join-Path $certsDir "gen-certs.sh"
[System.IO.File]::WriteAllText($genPath, $genScript, (New-Object System.Text.UTF8Encoding($false)))
try {
    & docker run --rm -v "${certsDir}:/certs" -w /certs `
        -e "MQTT_HOST=$mqttHost" -e "MQTT_INTERNAL_HOST=$internalHost" `
        alpine:3.20 sh /certs/gen-certs.sh
    if ($LASTEXITCODE -ne 0) { Die "certificate generation failed" }
} finally {
    Remove-Item -LiteralPath $genPath -ErrorAction SilentlyContinue
}

# --- 3. Password file with two accounts -----------------------------------
Write-Host "[setup] hashing MQTT passwords"
$passwdScript = @'
rm -f /out/passwd
mosquitto_passwd -c -b /out/passwd "$BU" "$BP"
mosquitto_passwd -b /out/passwd "$DU" "$DP"
chmod 644 /out/passwd
'@
$passwdScript = $passwdScript -replace "`r`n", "`n"
& docker run --rm -v "${OutDir}:/out" `
    -e "BU=$backendUser" -e "BP=$backendPass" -e "DU=$deviceUser" -e "DP=$devicePass" `
    eclipse-mosquitto:2 sh -ec $passwdScript
if ($LASTEXITCODE -ne 0) { Die "password hashing failed" }

# --- 4. Render the topic ACL from the template ----------------------------
Write-Host "[setup] rendering topic ACL"
$acl = Get-Content -Raw -LiteralPath $aclTemplate
$acl = $acl -replace "`r`n", "`n"
$acl = $acl.Replace("__MQTT_BACKEND_USER__", $backendUser)
$acl = $acl.Replace("__MQTT_DEVICE_USER__", $deviceUser)
$acl = $acl.Replace("__MQTT_TELEMETRY_TOPIC__", $telemetry)
$acl = $acl.Replace("__MQTT_COMMAND_TOPIC__", $command)
[System.IO.File]::WriteAllText((Join-Path $OutDir "acl"), $acl, (New-Object System.Text.UTF8Encoding($false)))

Write-Host "[setup] done. Output: $OutDir"
Write-Host "[setup] Copy $certsDir/ca.crt into the ESP32 secrets.h (SMARTHOME_MQTT_CA_CERT)."
