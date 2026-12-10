targetScope = 'resourceGroup'

@description('Azure region for the hosting resources.')
param location string = resourceGroup().location

@description('Stable environment name used to derive unique resource names.')
param environmentName string = 'tradeguard'

var token = uniqueString(subscription().id, resourceGroup().id, location, environmentName)
var planName = 'azpln${token}'
var identityName = 'azid${token}'
var workspaceName = 'azlaw${token}'
var insightsName = 'azai${token}'
var apiName = 'azapi${token}'
var webName = 'azweb${token}'
var webOrigin = 'https://${webName}.azurewebsites.net'
var diagnosticsName1 = 'azd${token}1'
var diagnosticsName2 = 'azd${token}2'

// Both demo apps share one small Linux plan to keep the deployment simple.
resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: planName
  location: location
  kind: 'linux'
  sku: {
    name: 'B1'
    tier: 'Basic'
    size: 'B1'
    family: 'B'
    capacity: 1
  }
  properties: {
    reserved: true
  }
}

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: identityName
  location: location
}

resource workspace 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: workspaceName
  location: location
  properties: {
    retentionInDays: 30
    sku: {
      name: 'PerGB2018'
    }
    features: {
      enableLogAccessUsingOnlyResourcePermissions: true
    }
  }
}

resource insights 'Microsoft.Insights/components@2020-02-02' = {
  name: insightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: workspace.id
    RetentionInDays: 30
  }
}

var insightsConnectionString = insights.properties.ConnectionString

// The assigned identity is ready for future passwordless Azure service access; no credentials are embedded.
resource api 'Microsoft.Web/sites@2023-12-01' = {
  name: apiName
  location: location
  kind: 'app,linux'
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identity.id}': {}
    }
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    clientAffinityEnabled: false
    siteConfig: {
      linuxFxVersion: 'PYTHON|3.12'
      appCommandLine: 'gunicorn backend.main:app --workers 2 --worker-class uvicorn.workers.UvicornWorker --bind=0.0.0.0:8000 --timeout 120'
      alwaysOn: true
      healthCheckPath: '/health'
      cors: {
        allowedOrigins: [
          webOrigin
        ]
        supportCredentials: false
      }
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: insightsConnectionString
        }
        {
          name: 'CORS_ORIGINS'
          value: webOrigin
        }
        {
          name: 'CORS_ORIGIN_REGEX'
          value: ''
        }
        {
          name: 'PROFITPILOT_DB'
          value: '/home/data/profitpilot.db'
        }
        {
          name: 'PROFITPILOT_UPLOADS'
          value: '/home/data/uploads'
        }
        {
          name: 'PROFITPILOT_DATA'
          value: '/home/site/wwwroot/data/demo'
        }
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'true'
        }
      ]
    }
  }
}

resource web 'Microsoft.Web/sites@2023-12-01' = {
  name: webName
  location: location
  kind: 'app,linux'
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identity.id}': {}
    }
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    clientAffinityEnabled: false
    siteConfig: {
      linuxFxVersion: 'NODE|22-lts'
      appCommandLine: 'npm start -- --hostname 0.0.0.0 --port 8080'
      alwaysOn: true
      healthCheckPath: '/tradeguard'
      cors: {
        allowedOrigins: [
          webOrigin
        ]
        supportCredentials: false
      }
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: insightsConnectionString
        }
        {
          name: 'NEXT_PUBLIC_API_URL'
          value: 'https://${apiName}.azurewebsites.net'
        }
        {
          name: 'PORT'
          value: '8080'
        }
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'true'
        }
      ]
    }
  }
}

resource apiDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: diagnosticsName1
  scope: api
  properties: {
    workspaceId: workspace.id
    logs: [
      {
        categoryGroup: 'allLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

resource webDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: diagnosticsName2
  scope: web
  properties: {
    workspaceId: workspace.id
    logs: [
      {
        categoryGroup: 'allLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

output apiAppName string = api.name
output apiUrl string = 'https://${api.properties.defaultHostName}'
output webAppName string = web.name
output webUrl string = 'https://${web.properties.defaultHostName}'
output appServicePlanName string = plan.name
