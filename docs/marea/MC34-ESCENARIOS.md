# MC-34: escenarios deterministas de software

Cada escenario parte de una sesión local, HUB y fuente conectados, una muestra válida de 2 m/s y reloj fijo. Seleccionarlo reinicia esa base; la identidad solo simula el contexto y no autentica un dispositivo real. `scripts/mc34-scenarios.test.mjs` prueba cada resultado, su repetición y el retorno a operación normal.

| Escenario | Evento | Resultado y regla | Recuperación |
| --- | --- | --- | --- |
| NORMAL_OPERATION | Admisión de muestra válida | Lectura actual | Ya operativo |
| HUB_DISCONNECTED | Desconectar gateway | Fuente no disponible | HUB_RECOVERY |
| HUB_RECOVERY | Desconectar, conectar y emitir muestra válida | HUB actual; reconectar no fabrica muestras | Ya operativo |
| SENSOR_DISCONNECTED | Desconectar fuente | Fuente no disponible | SENSOR_RECOVERY |
| SENSOR_INVALID | Emitir velocidad negativa | Se rechaza; conserva historial | SENSOR_RECOVERY o muestra válida |
| SENSOR_STALE | Avanzar reloj 61 s | Última lectura antigua, no actual | Muestra válida |
| SENSOR_RECOVERY | Desconectar, conectar y emitir muestra válida | Lectura actual | Ya operativo |
| DISPLAY_CONNECTION_LOST | Desconectar DISPLAY | DISPLAY no presenta valores como actuales | DISPLAY_RECOVERY |
| DISPLAY_RECOVERY | Desconectar y conectar DISPLAY | Conexión restablecida | Ya operativo |
| WATCH_ALERT_TRIGGERED | Emitir 6 m/s | Alerta de demostración pendiente | Reconocimiento y entrega simulada |
| WATCH_ALERT_ACKNOWLEDGED | Emitir 6 m/s y reconocer | Alerta reconocida | Ya reconocida |
| WATCH_NETWORK_LOSS | Desconectar monitor | Monitor no disponible | WATCH_RECOVERY |
| WATCH_NOTIFICATION_FAILED | Crear alerta y fallar entrega | Cola local fallida; no hay entrega externa | WATCH_RECOVERY |
| WATCH_RECOVERY | Fallar, reconectar, reintentar y emitir muestra válida | Entrega local simulada y monitor actual | Ya operativo |
| UNAUTHORIZED_SOURCE | Emitir fuente distinta | Rechazo sin sustituir lectura | Muestra válida |
| INVALID_CAPABILITY | Emitir capacidad desconocida | Rechazo sin sustituir lectura | Muestra válida |
| CONTRACT_INCOMPATIBLE | Emitir versión desconocida | Rechazo sin sustituir lectura | Muestra válida |

La velocidad y umbral son sintéticos y no constituyen recomendaciones de seguridad ni compatibilidad física.
