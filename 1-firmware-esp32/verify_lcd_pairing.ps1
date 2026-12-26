$ErrorActionPreference='Stop'
$src=Join-Path $PSScriptRoot 'SmartHome_ESP32_WiFi_MQTT'
$ble=Get-Content "$src/SoraBle.cpp" -Raw
$net=Get-Content "$src/SoraNetwork.cpp" -Raw
$portal=Get-Content "$src/SoraPortal.cpp" -Raw
$main=Get-Content "$src/SmartHome_ESP32_WiFi_MQTT.ino" -Raw
$tests=[ordered]@{
 'Claim only through encrypted BLE' = $net.Contains('nearby && !remote && op=="device.claim"') -and $ble.Contains('protocomm_security2')
 'Persist only after confirmation' = $ble -match 'soraConfirm[\s\S]+putBytes\("owner"'
 'OTP limited to 2 minutes' = $ble.Contains('120000U')
 'BLE verifier rotates after claim' = $ble.Contains('restartAfter') -and $ble.Contains('free(')
 'Pairing restricted until confirmed' = $net.Contains('soraOtpMode() && op!="device.info"')
 'Portal cannot pair a phone' = $portal.Contains('soraRequest(web.arg("plain"),UINT32_MAX)')
 'Web key restricted to local portal' = $net.Contains('owner==UINT32_MAX && !nearby && !remote')
 'AP reopens after offline cooldown' = $portal.Contains('30000U') -and $portal.Contains('soraStartPortal();')
 'Recovery requires button held from boot' = $main.Contains('recoveryButton') -and $main.Contains('6000U')
 'Fire warning keeps display priority' = $main -match 'if \(coLua\)[^}]*PHAT HIEN LUA![\s\S]{0,450}soraPairCode'
 'Bounded BLE window before TLS retries' = $ble.Contains('millis()-releasedAt<30000U') -and $ble.Contains('millis()-opened<120000U')
 'Keep associated network during BLE or broker outage' = $net.Contains('associated=true;') -and !$net.Contains('serviceSince') -and !$net.Contains('testingPrimary')
 'No code or secret in serial output' = $ble -notmatch 'Serial[^\r\n]*(secret|otpCode|credential|pendingSecret)'
}
$tests.GetEnumerator() | ForEach-Object { "$($_.Key) = $($_.Value)" }
if($tests.Values -contains $false){ exit 1 }
