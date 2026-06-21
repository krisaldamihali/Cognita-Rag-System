param(
  [ValidateSet("dev", "build", "start")]
  [string]$Command = "dev"
)

function Import-DotEnv {
  param([string]$Path)

  if (-not (Test-Path $Path)) {
    return
  }

  Get-Content $Path | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith("#")) {
      return
    }

    if ($line -match "^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$") {
      $name = $matches[1]
      $value = $matches[2].Trim()

      if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
        $value = $value.Substring(1, $value.Length - 2)
      }

      [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
  }
}

Import-DotEnv ".env"

$env:DATABASE_URL = "file:./cognita.db"
$env:NEXT_PUBLIC_APP_URL = "http://127.0.0.1:3000"
$env:LLM_FALLBACK_CHAIN = "gemini-2.5-flash-lite,gemini-2.0-flash,gemini-2.0-flash-lite"
$env:RAG_RUNTIME = "python"
$env:PYTHON_RAG_URL = "http://127.0.0.1:8001"

if ($Command -eq "dev") {
  npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
} elseif ($Command -eq "build") {
  npm.cmd run build
} else {
  npm.cmd run start -- --hostname 127.0.0.1 --port 3000
}
