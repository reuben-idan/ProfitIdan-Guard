$ErrorActionPreference = 'Continue'

$subscription = az account show --query id --output tsv
if ($LASTEXITCODE -ne 0 -or -not $subscription) {
    throw 'Could not determine the active Azure subscription.'
}
$subscription = $subscription.Trim()
$resourceGroup = 'rg-tradeguard-hackathon'
$location = 'westus3'
$template = Join-Path $PSScriptRoot 'main.bicep'
$parameters = Join-Path $PSScriptRoot 'main.parameters.json'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

az account set --subscription $subscription
if ($LASTEXITCODE -ne 0) { throw 'Could not select the target Azure subscription.' }

$resourceGroupExists = az group exists --name $resourceGroup --output tsv
if ($LASTEXITCODE -ne 0) { throw 'Could not check the deployment resource group.' }
if ($resourceGroupExists.Trim() -ne 'true') {
    az group create --name $resourceGroup --location $location --output none
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the deployment resource group.' }
}

az deployment group validate `
    --resource-group $resourceGroup `
    --template-file $template `
    --parameters "@$parameters" `
    --output none
if ($LASTEXITCODE -ne 0) { throw 'Bicep deployment validation failed.' }

az deployment group what-if `
    --name 'tradeguard-hosting' `
    --resource-group $resourceGroup `
    --template-file $template `
    --parameters "@$parameters" `
    --output table
if ($LASTEXITCODE -ne 0) { throw 'Azure deployment preview failed.' }

$deploymentJson = az deployment group create `
    --name 'tradeguard-hosting' `
    --resource-group $resourceGroup `
    --template-file $template `
    --parameters "@$parameters" `
    --output json
if ($LASTEXITCODE -ne 0) { throw 'Azure resource deployment failed.' }

$deployment = $deploymentJson | ConvertFrom-Json
$apiName = $deployment.properties.outputs.apiAppName.value
$apiUrl = $deployment.properties.outputs.apiUrl.value
$webName = $deployment.properties.outputs.webAppName.value
$webUrl = $deployment.properties.outputs.webUrl.value
if (-not $apiName -or -not $apiUrl -or -not $webName -or -not $webUrl) {
    throw 'Azure deployment completed without the expected web app outputs.'
}

$stagingRoot = Join-Path $env:TEMP "tradeguard-deploy-$PID"
$backendStage = Join-Path $stagingRoot 'backend'
$frontendStage = Join-Path $stagingRoot 'frontend'
$backendZip = Join-Path $stagingRoot 'backend.zip'
$frontendZip = Join-Path $stagingRoot 'frontend.zip'

try {
    New-Item -ItemType Directory -Path $backendStage, $frontendStage -Force | Out-Null
    $backendSource = Join-Path $projectRoot 'backend'
    $backendFiles = Get-ChildItem $backendSource -Recurse -File -Filter '*.py' |
        Where-Object { $_.FullName -notmatch '[\\/](?:__pycache__|tests)[\\/]' }
    foreach ($file in $backendFiles) {
        $relativePath = [System.IO.Path]::GetRelativePath($backendSource, $file.FullName)
        $destination = Join-Path (Join-Path $backendStage 'backend') $relativePath
        New-Item -ItemType Directory -Path (Split-Path $destination) -Force | Out-Null
        Copy-Item $file.FullName $destination
    }
    New-Item -ItemType Directory -Path (Join-Path $backendStage 'data') -Force | Out-Null
    Copy-Item (Join-Path $projectRoot 'data\demo') (Join-Path $backendStage 'data\demo') -Recurse
    Copy-Item (Join-Path $projectRoot 'requirements.txt') $backendStage
    Compress-Archive -Path (Join-Path $backendStage '*') -DestinationPath $backendZip -Force

    foreach ($directory in @('app', 'components', 'lib', 'public')) {
        $source = Join-Path $projectRoot "frontend\$directory"
        if (Test-Path -LiteralPath $source) {
            Copy-Item $source (Join-Path $frontendStage $directory) -Recurse
        }
    }
    foreach ($file in @('package.json', 'package-lock.json', 'next.config.mjs', 'postcss.config.mjs', 'tailwind.config.ts', 'tsconfig.json', 'next-env.d.ts')) {
        $source = Join-Path $projectRoot "frontend\$file"
        if (Test-Path -LiteralPath $source) {
            Copy-Item $source $frontendStage
        }
    }
    Compress-Archive -Path (Join-Path $frontendStage '*') -DestinationPath $frontendZip -Force

    az webapp deploy `
        --resource-group $resourceGroup `
        --name $apiName `
        --src-path $backendZip `
        --type zip `
        --clean true `
        --restart true `
        --track-status false `
        --timeout 900000
    if ($LASTEXITCODE -ne 0) { throw 'Backend package deployment failed.' }

    az webapp deploy `
        --resource-group $resourceGroup `
        --name $webName `
        --src-path $frontendZip `
        --type zip `
        --clean true `
        --restart true `
        --track-status false `
        --async true `
        --timeout 900000
    if ($LASTEXITCODE -ne 0) { throw 'Frontend package deployment failed.' }
}
finally {
    if (Test-Path -LiteralPath $stagingRoot) {
        Remove-Item -LiteralPath $stagingRoot -Recurse -Force
    }
}

$health = $null
$lastHealthError = 'No response received.'
for ($attempt = 1; $attempt -le 18; $attempt++) {
    try {
        $health = Invoke-RestMethod -Uri "$apiUrl/health" -TimeoutSec 15
        if ($health.status -eq 'ok') { break }
        $lastHealthError = "Unexpected health response: $($health | ConvertTo-Json -Compress)"
    }
    catch {
        $lastHealthError = $_.Exception.Message
    }
    Start-Sleep -Seconds 10
}
if (-not $health -or $health.status -ne 'ok') {
    throw "Backend health check failed at $apiUrl/health. $lastHealthError"
}

$page = $null
$lastPageError = 'No response received.'
for ($attempt = 1; $attempt -le 36; $attempt++) {
    try {
        $page = Invoke-WebRequest -Uri "$webUrl/tradeguard" -TimeoutSec 30
        if ($page.StatusCode -eq 200) { break }
        $lastPageError = "Unexpected HTTP status $($page.StatusCode)."
    }
    catch {
        $lastPageError = $_.Exception.Message
    }
    Start-Sleep -Seconds 10
}
if (-not $page -or $page.StatusCode -ne 200) {
    throw "Frontend health check failed at $webUrl/tradeguard. $lastPageError"
}

Write-Output "Backend ready: $apiUrl"
Write-Output "TradeGuard demo ready: $webUrl/tradeguard"
