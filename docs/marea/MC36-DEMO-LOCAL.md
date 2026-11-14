# Demo MAREA: ejecución local

Esta es una demostración sintética interna, no apta para navegación ni actuación física. No requiere pagos ni credenciales de producción. El servidor escucha únicamente en loopback; no se debe publicar.

## Preparación

Requisitos: Node.js 22.12+ de la rama 22 o 24+ (probado con 24.18), npm, Chromium para pruebas y dos repositorios hermanos. La revisión de [Open Marine](https://github.com/manuelxose/open-marine) utilizada para la integración MC-32 es `3ed9a299dd087d2d4874125b5e2fc3b74dcd359b`. Mantener esa revisión en `../open-marine-mc32`, o indicar su ruta absoluta mediante `MC32_OPEN_MARINE_PATH`. No modificar un checkout ajeno; crear uno aislado si es necesario.

En Open Marine instalar las dependencias y compilar el contrato y el simulador:

```powershell
npm ci
npm run build:contract
npm run build:autopilot
```

En este repositorio:

```powershell
npm ci
npm run build:landing:preview
./scripts/mc36-demo.ps1
```

El script valida el contrato y las huellas del simulador antes de arrancar. Si falla, revisar la revisión, los builds de Open Marine y `MC32_OPEN_MARINE_PATH`; no eliminar las comprobaciones. Abrir [la demo local](http://127.0.0.1:4302/internal/demo), entrar en FLEET y usar la credencial sintética `test-only-admin-credential`. Para los demás perfiles, sustituir `admin` por `installer`, `integrator`, `distributor`, `coordinator` u `owner`. Son credenciales de demostración conocidas, sin acceso de producción.

## Reinicio y cierre

También se puede iniciar un supervisor local con `node scripts/mc36-supervisor.mjs` (requiere Chromium de Playwright: `npx playwright install chromium`). Abre una ventana de navegador aislada y un servidor propio en loopback. En la terminal, escribir `r` y pulsar Intro cierra ese contexto y ese proceso, y abre una nueva demo con el estado inicial; `q` o Ctrl+C cierra ambos. No reutiliza ni borra el perfil normal del navegador. Cada reinicio invalida las sesiones y elimina los historiales de esa instancia. El control está en la terminal, no en la página. Si falla el arranque o la comprobación MC-32, no se declara listo; corregir el error y volver a iniciar el supervisor. `node --test scripts/mc36-supervisor.test.mjs` verifica dos reinicios sin abrir ventanas visibles.

Detener el proceso con Ctrl+C y ejecutar de nuevo `./scripts/mc36-demo.ps1` para comenzar desde el estado inicial del servidor. La sesión y los historiales de simulación se pierden al detenerlo; no existe persistencia de estos datos entre reinicios. El navegador puede conservar datos locales, por lo que no se ha demostrado un reinicio integral de todos los dominios. Recargar la página no equivale a un reinicio completo. Durante la sesión, los controles de escenario permiten provocar y recuperar fallos simulados.

Para una evaluación aislada, usar un proceso dedicado y abrir la demo conectada en un perfil privado nuevo, sin otras ventanas privadas activas. Para repetirla, cerrar ese perfil, detener el proceso, arrancarlo de nuevo y abrir otro perfil privado nuevo. Esto evita reutilizar la ruta, preferencias y caché del navegador; reiniciar el servidor afecta a todas las sesiones conectadas a ese proceso. `npm run test:mc36:reset` comprueba dos ciclos con sesiones, facturas, rutas, medición SENSE, alertas y fallo PILOT simulado. No verifica una parada física ni un botón de reinicio.

Si el puerto 4302 está ocupado, cerrar el proceso que lo usa antes de arrancar. Para diagnosticar un fallo, comprobar que `npm run build:landing:preview` terminó correctamente y que el contrato MC-32 y el simulador están compilados en la ruta indicada. Las comprobaciones de seguridad fallan en cerrado si sus huellas no coinciden.

Las verificaciones de dominio y navegador existentes se ejecutan con `npm run test:mc33`, `npm run test:mc34`, `npm run test:mc35` y sus variantes `:e2e`; las pruebas de navegador compilan su propio preview y necesitan Chromium (`npx playwright install chromium`). No ejecutar las suites de navegador contra el servidor manual activo cuando utilicen el mismo puerto.
