# Isolated HTTP auth smoke test. Uses only a temporary JSON store and fake MQTT endpoint.
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ASPNETCORE_URLS = 'http://127.0.0.1:5205'
$env:Storage__Provider = 'Json'
$env:Auth__Enabled = 'true'
$env:Auth__OperatorUser = 'operator'
$env:Auth__OperatorPassword = 'operator-password-for-test'
$env:Auth__ViewerUser = 'viewer'
$env:Auth__ViewerPassword = 'viewer-password-for-test'
$env:Auth__SigningKey = 'stage6-test-signing-key-0123456789-ABCDEFGHIJKLMNOPQRSTUVWXYZ'
$env:MqttSettings__Host = '127.0.0.1'
$env:MqttSettings__Port = '1'
$env:MqttSettings__UseTls = 'true'
$env:MqttSettings__Username = 'test-backend'
$env:MqttSettings__Password = 'test-password'
$env:Cors__AllowedOrigins__0 = 'https://home.example.com'
$base = 'http://127.0.0.1:5205'
$api = Join-Path $repo '2-backend-csharp/SmartHome.Api/SmartHome.Api.csproj'
$process = Start-Process dotnet -ArgumentList @('run', '--no-build', '--no-launch-profile', '--project', $api) -WindowStyle Hidden -PassThru
try {
    $ready = $false
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        Start-Sleep -Milliseconds 500
        try {
            $info = Invoke-RestMethod "$base/api/system/info"
            $ready = $true
            break
        } catch { }
    }
    if (-not $ready) { throw 'API did not start on 127.0.0.1:5205' }

    $unauth = (Invoke-WebRequest "$base/api/device/status" -SkipHttpErrorCheck).StatusCode
    $badLogin = (Invoke-WebRequest "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"username":"operator","password":"wrong"}' -SkipHttpErrorCheck).StatusCode
    $operator = Invoke-RestMethod "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"username":"operator","password":"operator-password-for-test"}'
    $viewer = Invoke-RestMethod "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"username":"viewer","password":"viewer-password-for-test"}'
    $viewerHeaders = @{ Authorization = "Bearer $($viewer.accessToken)" }
    $operatorHeaders = @{ Authorization = "Bearer $($operator.accessToken)" }
    $viewerStatus = (Invoke-WebRequest "$base/api/device/status" -Headers $viewerHeaders -SkipHttpErrorCheck).StatusCode
    $viewerCommand = (Invoke-WebRequest "$base/api/device/command" -Method Post -Headers $viewerHeaders -ContentType 'application/json' -Body '{"cmd":"LIGHT","value":"ON"}' -SkipHttpErrorCheck).StatusCode
    $operatorCommand = (Invoke-WebRequest "$base/api/device/command" -Method Post -Headers $operatorHeaders -ContentType 'application/json' -Body '{"cmd":"LIGHT","value":"ON"}' -SkipHttpErrorCheck).StatusCode
    $hubUnauth = (Invoke-WebRequest "$base/hubs/smarthome/negotiate?negotiateVersion=1" -Method Post -SkipHttpErrorCheck).StatusCode
    $hubAuth = (Invoke-WebRequest "$base/hubs/smarthome/negotiate?negotiateVersion=1" -Method Post -Headers $operatorHeaders -SkipHttpErrorCheck).StatusCode
    $allowedCors = (Invoke-WebRequest "$base/api/device/status" -Headers @{ Origin = 'https://home.example.com'; Authorization = "Bearer $($operator.accessToken)" } -SkipHttpErrorCheck).Headers['Access-Control-Allow-Origin']
    $deniedCors = (Invoke-WebRequest "$base/api/device/status" -Headers @{ Origin = 'https://other.example.com'; Authorization = "Bearer $($operator.accessToken)" } -SkipHttpErrorCheck).Headers['Access-Control-Allow-Origin']
    $lastRateStatus = 0
    for ($attempt = 0; $attempt -lt 5; $attempt++) {
        $lastRateStatus = (Invoke-WebRequest "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"username":"operator","password":"wrong"}' -SkipHttpErrorCheck).StatusCode
    }
    $result = [ordered]@{
        authRequired = $info.authRequired
        unauthStatus = $unauth
        badLogin = $badLogin
        viewerStatus = $viewerStatus
        viewerCommand = $viewerCommand
        operatorCommandWithBrokerOffline = $operatorCommand
        hubUnauth = $hubUnauth
        hubAuth = $hubAuth
        allowedCors = $allowedCors
        deniedCors = $deniedCors
        rateLimit = $lastRateStatus
    }
    $result | ConvertTo-Json -Compress
    if (-not $info.authRequired -or $unauth -ne 401 -or $badLogin -ne 401 -or $viewerStatus -ne 200 -or $viewerCommand -ne 403 -or $operatorCommand -ne 503 -or $hubUnauth -ne 401 -or $hubAuth -ne 200 -or $allowedCors -ne 'https://home.example.com' -or $deniedCors -or $lastRateStatus -ne 429) {
        throw 'Authentication smoke test failed'
    }
} finally {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
}
