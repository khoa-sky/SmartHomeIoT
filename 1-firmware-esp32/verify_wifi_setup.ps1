$ErrorActionPreference = 'Stop'
$dir = Join-Path $PSScriptRoot 'SmartHome_ESP32_WiFi_MQTT'
$net = Get-Content "$dir/SoraNetwork.cpp" -Raw
$remote = Get-Content "$dir/SoraRemote.cpp" -Raw
$main = Get-Content "$dir/SmartHome_ESP32_WiFi_MQTT.ino" -Raw
$checks = [ordered]@{
  'Scan during backoff' = $net -notmatch 'busy \|\| reconnect\) return fail'
  'Scan failure is explicit' = $net.Contains('fail("WIFI_SCAN_FAILED")')
  'BLE response budget' = $net.Contains('cJSON_PrintPreallocated') -and $net.Contains('"nextOffset"')
  'All remote writes share timestamp guard' = $remote -match 'if\(remove \|\| !strcmp\(op,"wifi.save"\) \|\| !strcmp\(op,"wifi.reorder"\)\)\{[\s\S]*?store.putULong64'
  'Only browser may edit options or forget a network' = $remote.Contains('bool options=browser &&') -and $remote.Contains('if(remove && (!browser || !cJSON_IsTrue')
  'Require verification on remote save' = $remote.Contains('!remove && !options && !cJSON_IsTrue(verify)')
  'Confirmed replacement after successful trial' = $net.Contains('replaceSsid') -and $net.Contains('replaceAt>=0 && !next.remove(replaceAt)')
  'Active remote deletion rejected' = $net.Contains('fail("ACTIVE_NETWORK")')
  'Legacy profile checksum verified before migration' = $net -match 'old.crc!=esp_crc32_le[\s\S]*?r.set.migrate\(old.set\)'
  'Signal and security travel together' = $net.Contains('secured[j]=secured[j-1]') -and $net.Contains('WiFi.encryptionType(i)!=WIFI_AUTH_OPEN')
  'Unknown SSID rejected' = $net.Contains('if(reorder && idx<0) return fail("NOT_FOUND")')
  'Recover BLE after MQTT outage' = $main -match 'now-brokerDownSince>=\d+U[\s\S]{1,100}soraStartBle\('
}
$checks.GetEnumerator() | ForEach-Object { Write-Output "$($_.Key) = $($_.Value)" }
if ($checks.Values -contains $false) { exit 1 }
