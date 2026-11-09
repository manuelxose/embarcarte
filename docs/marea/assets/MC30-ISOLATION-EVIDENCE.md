# MC-30 — comprobación de aislamiento

- Revisión ejecutable comprobada: `8f673d4`; 9 de noviembre de 2026. El código de producción no cambió en los commits de evidencia posteriores.
- `angular.json` copia `public/` al proyecto de producción; los dos patrones que copian los SVG internos pertenecen al proyecto separado `marea-landing-preview`. La ruta `internal/assets` solo está registrada en las rutas y rutas de servidor del preview. El servidor público sirve los archivos del directorio de salida de producción y también `DATA_DIR/uploads`; el preview escucha en loopback y comprueba `Host`.
- Se inspeccionaron los 330 archivos de `dist/embarcarte`: ninguna huella coincide con los doce SVG del manifiesto, y ningún archivo textual examinado contiene nombres de esos SVG, `/mc29-assets/` ni `/internal/assets`. Estas búsquedas no demuestran por sí solas ausencia de todas las posibles formas de fuga.
- En el servidor de producción local, `/internal/assets` y las doce rutas `/mc29-assets/<slug>.svg` devolvieron 404. En el preview, la ruta interna devolvió 200 con Host permitido y 403 con `Host: evil.example`.
- Con la configuración local por defecto no existía `data/uploads` durante esta comprobación. No se han inspeccionado directorios de cargas de ningún despliegue externo. El análisis textual de salida incluyó HTML, JS, MJS, JSON, XML, TXT y CSS, incluidos los ficheros del servidor.
- Controles negativos de la búsqueda: una copia del contenido de un SVG y una referencia `/mc29-assets/ais-receive-concept.svg` insertada en una muestra en memoria fueron detectadas; una muestra inocua no lo fue. No se modificó la salida de producción para esta prueba.

Esta evidencia se refiere a la compilación y configuración inspeccionadas y no autoriza por sí sola publicar o exponer el preview. No cubre todas las rutas posibles, representaciones transformadas o codificadas, ni los canales y configuraciones de despliegues externos.
