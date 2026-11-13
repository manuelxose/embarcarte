$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root

if (-not $env:MC32_OPEN_MARINE_PATH) {
  $env:MC32_OPEN_MARINE_PATH = Join-Path (Split-Path -Parent $root) 'open-marine-mc32'
}
if (-not (Test-Path -LiteralPath 'dist/marea-landing-preview/server/server.mjs')) {
  throw 'Falta el preview compilado. Ejecuta npm run build:landing:preview.'
}

node --input-type=module -e 'import { readFileSync } from "node:fs"; import { createMc35Mc32Safety } from "./scripts/mc35-mc32-safety.mjs"; const pin = JSON.parse(readFileSync("./scripts/mc32-contract-pin.json")); await createMc35Mc32Safety({ marine: process.env.MC32_OPEN_MARINE_PATH, contractHash: pin.sha256, state: () => null }); console.log("Puente MC-32 verificado.");'
if ($LASTEXITCODE -ne 0) { throw 'El puente MC-32 no está disponible o no coincide con el contrato fijado.' }

$env:MAREA_LANDING_PREVIEW_PORT = '4302'
$env:MAREA_MC35_DEMO_CREDENTIALS = '{"admin":"test-only-admin-credential","installer":"test-only-installer-credential","integrator":"test-only-integrator-credential","distributor":"test-only-distributor-credential","coordinator":"test-only-coordinator-credential","owner":"test-only-owner-credential"}'
Write-Host 'Demo sintética: http://127.0.0.1:4302/internal/demo'
Write-Host 'Credencial admin: test-only-admin-credential. Ctrl+C detiene y reinicia el estado al volver a arrancar.'
node dist/marea-landing-preview/server/server.mjs
if ($LASTEXITCODE -ne 0) { throw "El servidor terminó con código $LASTEXITCODE." }
