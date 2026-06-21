param(
  [string]$ExternalEnv = "C:\Users\User\Desktop\Insurance SYSTEM\RAG---Insurance\.env"
)

& "$PSScriptRoot\run-next-with-external-env.ps1" -Command dev -ExternalEnv $ExternalEnv
