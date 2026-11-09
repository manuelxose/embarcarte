# MC-30 — medición del preview interno

- Revisión ejecutable: `8f673d4`; 9 de noviembre de 2026.
- URL: `http://127.0.0.1:4302/internal/assets`, servidor SSR local y build del preview Angular.
- Una navegación Chromium por ancho, caché nueva y sin limitación artificial de red o CPU. El ancho no simula por sí mismo el hardware ni la red de un móvil. Medidas de laboratorio, no datos de campo ni garantía de rendimiento.
- Las doce imágenes SVG se solicitaron en ambas visitas: 20.083 bytes de contenido y 23.683 bytes de transferencia, incluidas cabeceras estimadas por Resource Timing. Los nueve SVG MC-30 suman 15.181 bytes en disco.

| Ancho | First contentful paint | LCP | CLS | Duración de tareas largas acumulada | Navegación hasta load |
| --- | ---: | ---: | ---: | ---: | ---: |
| 320 px | 124 ms | 124 ms | 0,03852 | 81 ms | 237,7 ms |
| 1440 px | 208 ms | 208 ms | 0 | 109 ms | 358,4 ms |

LCP, CLS y tareas largas proceden de PerformanceObserver y se recogieron al llegar a `networkidle`; los valores son una sola muestra local. El contrato `ASSET-PIPELINE.md` §8.3 establece 400 kB como objetivo y 600 kB como máximo para imágenes totales por página: los 20.083 bytes de SVG están por debajo de ambos. No se ha encontrado un umbral específico para LCP, CLS o tareas largas de este preview, por lo que se registran sin calificarlos como PASS. La carga ejecuta el JavaScript del preview; los gráficos son SVG estáticos.
