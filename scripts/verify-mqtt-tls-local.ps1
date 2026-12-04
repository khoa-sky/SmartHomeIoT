# Read-only smoke against the existing public test topic. Never sends a device command.
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ASPNETCORE_URLS = 'http://127.0.0.1:5206'
$env:Storage__Provider = 'Json'
$env:Auth__Enabled = 'false'
$env:MqttSettings__Host = 'broker.emqx.io'
$env:MqttSettings__Port = '8883'
$env:MqttSettings__UseTls = 'true'
$env:MqttSettings__Username = ''
$env:MqttSettings__Password = ''
$api = Join-Path $repo '2-backend-csharp/SmartHome.Api/SmartHome.Api.csproj'
$process = Start-Process dotnet -ArgumentList @('run', '--no-build', '--no-launch-profile', '--project', $api) -WindowStyle Hidden -PassThru
try {
    $connected = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        Start-Sleep -Milliseconds 500
        try {
            $connection = Invoke-RestMethod 'http://127.0.0.1:5206/api/device/connection'
            if ($connection.brokerConnected) { $connected = $true; break }
        } catch { }
    }
    if (-not $connected) { throw 'Backend did not establish MQTT TLS connection within 15 seconds' }
    $state = Invoke-RestMethod 'http://127.0.0.1:5206/api/device/status'
    [ordered]@{
        brokerConnected = $connection.brokerConnected
        brokerPort = $connection.brokerPort
        telemetryReceived = [bool]$connection.lastPacketReceived
        deviceOnline = $state.online
        lastPacketReceived = $connection.lastPacketReceived
    } | ConvertTo-Json -Compress
} finally {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
}
