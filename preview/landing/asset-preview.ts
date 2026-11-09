import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marea-asset-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="asset-review">
      <header>
        <p>
          MC-29 · <span lang="en">INTERNAL REVIEW</span> / <span lang="es">REVISIÓN INTERNA</span>
        </p>
        <h1>MAREA · <span lang="en">Proposed</span> / <span lang="es">Propuesta</span></h1>
        <p lang="en">
          Conceptual artwork. The user has attested rights and trademark authorization; technical
          release is pending.
        </p>
        <p lang="es">
          Ilustraciones conceptuales. La persona usuaria ha confirmado derechos y autorización de
          marca; queda pendiente la entrega técnica.
        </p>
      </header>
      @for (asset of assets; track asset.id) {
        <article>
          <h2>
            {{ asset.id }} · <span lang="en">{{ asset.name.split(' / ')[0] }}</span>
            @if (asset.name.includes(' / ')) {
              / <span lang="es">{{ asset.name.split(' / ')[1] }}</span>
            }
          </h2>
          <img
            [src]="'/mc29-assets/' + asset.file"
            [alt]="asset.es"
            lang="es"
            [style.aspect-ratio]="asset.dimensions.replace(' × ', ' / ')"
            [attr.aria-describedby]="descriptions[asset.id] ? asset.id + '-description' : null"
          />
          @if (descriptions[asset.id]; as description) {
            <p [id]="asset.id + '-description'">
              <span lang="es">{{ description.es }}</span> /
              <span lang="en">{{ description.en }}</span>
            </p>
          }
          <p>
            <span lang="es">CONCEPTO · {{ asset.es }}</span> /
            <span lang="en">CONCEPT · {{ asset.en }}</span>
          </p>
          @if (asset.id === 'MR30-PILOT-001') {
            <ul>
              <li>
                <span lang="es">Supervisión humana prevista</span> /
                <span lang="en">Human supervision intended.</span>
              </li>
              <li>
                <span lang="es">Seguridad y controles: BLOQUEADOS</span> /
                <span lang="en">Safety and controls: BLOCKED.</span>
              </li>
              <li>
                <span lang="es">Sin gobierno remoto</span> / <span lang="en">No remote helm.</span>
              </li>
            </ul>
          }
          @if (asset.id === 'MR30-FLEET-001') {
            <ul>
              <li>
                <span lang="es">Dos organizaciones separadas en el concepto</span> /
                <span lang="en">Two organizations separated in the concept.</span>
              </li>
              <li>
                <span lang="es">Separación no verificada</span> /
                <span lang="en">Isolation unverified.</span>
              </li>
              <li>
                <span lang="es">Información de solo lectura prevista; no implementada</span> /
                <span lang="en">Intended read-only information; not implemented.</span>
              </li>
            </ul>
          }
          @if (asset.id === 'MR30-AIS-001') {
            <p>
              <span lang="es">Concepto · AIS · SOLO RECEPCIÓN</span> /
              <span lang="en">Concept · AIS · RECEIVE ONLY</span>
            </p>
            <ol>
              <li>
                <span lang="es">Emisiones AIS externas</span> /
                <span lang="en">External AIS broadcasts.</span>
              </li>
              <li>
                <span lang="es">Recepción y procesamiento previstos</span> /
                <span lang="en">Intended reception and processing: DEFINED_NOT_TESTED.</span>
              </li>
              <li>
                <span lang="es">Lista de blancos prevista</span> /
                <span lang="en">Intended target list: DEFINED_NOT_TESTED.</span>
              </li>
            </ol>
            <p>
              <span lang="es">Emisiones → receptor</span> /
              <span lang="en">Broadcasts → receiver</span>: DEFINED_NOT_TESTED.
            </p>
            <p>
              <span lang="es">Receptor → lista</span> /
              <span lang="en">Receiver → target list</span>: DEFINED_NOT_TESTED;
              <span lang="es">compatibilidad sin verificar</span> /
              <span lang="en">compatibility unverified</span>.
            </p>
            <p>
              <span lang="es">Transmisión AIS</span>: NOT_SUPPORTED.
              <span lang="es">Licencia del decodificador</span> /
              <span lang="en">Decoder licence</span>: BLOCKED (DEC-04).
            </p>
            <p>
              <span lang="es">Fuente</span> / <span lang="en">Source</span>:
              docs/marea/catalog/data/catalog-projection.json#AIS;
              docs/marea/compliance/MC-02-BLOCKERS-AND-DECISIONS.md.
            </p>
          }
          @if (asset.id === 'MR29-ECO-001') {
            <p>
              <span lang="es">Familias propuestas</span> / <span lang="en">Proposed families</span>:
              NAV, HUB, AIS, PILOT, SENSE, WATCH, DISPLAY, WEATHER, FLEET.
            </p>
            <p>
              <span lang="es"
                >Concepto: las conexiones y compatibilidades no están verificadas.</span
              >
              / <span lang="en">Concept: connections and compatibility are not verified.</span>
            </p>
          }
          <dl>
            <dt><span lang="en">Class</span> / <span lang="es">Clase</span></dt>
            <dd lang="en">{{ asset.classification }}</dd>
            <dt><span lang="en">Dimensions</span> / <span lang="es">Dimensiones</span></dt>
            <dd>{{ asset.dimensions }}</dd>
            <dt><span lang="en">Format</span> / <span lang="es">Formato</span></dt>
            <dd>SVG · {{ asset.bytes }} bytes</dd>
            <dt>Alt ES</dt>
            <dd lang="es">{{ asset.es }}</dd>
            <dt>Alt EN</dt>
            <dd lang="en">{{ asset.en }}</dd>
            <dt><span lang="en">Provenance</span> / <span lang="es">Procedencia</span></dt>
            <dd>
              <span lang="en">{{ asset.provenance.split(' / ')[0] }}</span> /
              <span lang="es">{{ asset.provenance.split(' / ')[1] }}</span>
            </dd>
            <dt><span lang="en">Rights</span> / <span lang="es">Derechos</span></dt>
            <dd>
              <span lang="en">User attestation recorded; technical release pending</span> /
              <span lang="es"
                >Declaración de la persona usuaria registrada; entrega técnica pendiente</span
              >
            </dd>
            <dt><span lang="en">Review</span> / <span lang="es">Revisión</span></dt>
            <dd>
              <span lang="en">Technical review pending</span> /
              <span lang="es">Revisión técnica pendiente</span>
            </dd>
            <dt>
              <span lang="en">Decision evidence</span> /
              <span lang="es">Evidencia de decisión</span>
            </dt>
            <dd>
              @if (asset.id.startsWith('MR30-')) {
                <span lang="en">User visual acceptance recorded; technical acceptance pending</span>
                /
                <span lang="es"
                  >Aceptación visual de la persona usuaria registrada; aceptación técnica
                  pendiente</span
                >
              } @else {
                <span lang="en">Visual and technical acceptance pending</span> /
                <span lang="es">Aceptación visual y técnica pendiente</span>
              }
            </dd>
            <dt><span lang="en">Target</span> / <span lang="es">Destino</span></dt>
            <dd>
              <span lang="en">{{ asset.target.split(' / ')[0] }}</span>
              @if (asset.target.includes(' / ')) {
                / <span lang="es">{{ asset.target.split(' / ')[1] }}</span>
              }
            </dd>
          </dl>
        </article>
      }
    </main>
  `,
  styles: `
    .asset-review {
      max-width: 76rem;
      margin: auto;
      padding: 2rem 1rem;
      color: #17365d;
      font-family: sans-serif;
    }
    header {
      border-bottom: 3px solid #1776ad;
      margin-bottom: 2rem;
    }
    article {
      margin: 2rem 0 4rem;
    }
    img {
      display: block;
      width: 100%;
      max-height: 35rem;
      object-fit: contain;
      background: #f2f9fd;
    }
    dl {
      display: grid;
      gap: 0.5rem 1rem;
    }
    @media (min-width: 40rem) {
      dl {
        grid-template-columns: minmax(8rem, 13rem) 1fr;
      }
    }
    dt {
      font-weight: 700;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class AssetPreview {
  readonly descriptions: Record<string, { es: string; en: string }> = {
    'MR30-NAV-001': {
      es: 'Un símbolo de embarcación y paneles de información sobre una superficie abstracta. No es una carta ni una captura de software real.',
      en: 'A vessel symbol and information panels on an abstract surface. This is not a chart or a production screenshot.',
    },
    'MR30-HUB-001': {
      es: 'Dos fuentes alimentan una pasarela conceptual que ofrece datos a dos aplicaciones. Las conexiones están propuestas y no se han probado.',
      en: 'Two sources feed a conceptual gateway that provides data to two applications. Connections are proposed and untested.',
    },
    'MR30-SENSE-001': {
      es: 'Cinco ámbitos de sensores rodean un registro de medición conceptual. Las medidas y la calibración no se han verificado.',
      en: 'Five sensing domains surround a conceptual measurement record. Measurements and calibration are unverified.',
    },
    'MR30-WATCH-001': {
      es: 'Una condición de la embarcación pasa por una conexión condicional hasta una vista remota. La conectividad y las notificaciones no están garantizadas.',
      en: 'A vessel condition passes through a conditional connection to a remote view. Connectivity and notifications are not assured.',
    },
    'MR30-WEATHER-001': {
      es: 'Una nube, símbolos de viento y olas y una línea temporal representan información meteorológica ilustrativa, sin datos en directo.',
      en: 'A cloud, wind and wave symbols, and a timeline represent illustrative weather information without live data.',
    },
    'MR30-DISPLAY-001': {
      es: 'Una pantalla abstracta muestra una vista de navegación y zonas de instrumentos. No es una fotografía ni una especificación de producto.',
      en: 'An abstract screen shows a navigation view and instrument areas. It is not a photograph or product specification.',
    },
    'MR30-PILOT-001': {
      es: 'Una persona al timón y un sistema de gobierno conceptual aparecen dentro de un límite de supervisión local; una conexión remota está tachada. La seguridad sigue bloqueada.',
      en: 'A person at the helm and a conceptual steering system are inside a local supervision boundary; a remote connection is crossed out. Safety remains blocked.',
    },
    'MR30-FLEET-001': {
      es: 'Dos áreas de organizaciones con registros de embarcaciones aparecen separadas. La información de solo lectura y el aislamiento son previstos, no implementados ni verificados.',
      en: 'Two organization areas with vessel records are separated. Read-only information and isolation are intended, not implemented or verified.',
    },
    'MR30-AIS-001': {
      es: 'Emisiones AIS externas llegan a un receptor conceptual y a una lista de blancos prevista. Las conexiones no están verificadas y la transmisión AIS no está soportada.',
      en: 'External AIS broadcasts reach a conceptual receiver and an intended target list. Connections are unverified and AIS transmission is not supported.',
    },
  };
  readonly assets = [
    {
      id: 'MR30-NAV-001',
      name: 'NAV',
      file: 'nav-navigation-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1605,
      es: 'Entorno conceptual de navegación; no representa cartas autorizadas ni software certificado',
      en: 'Conceptual navigation environment; not licensed charts or certified software',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'NAV concept / concepto',
    },
    {
      id: 'MR30-HUB-001',
      name: 'HUB',
      file: 'hub-gateway-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1694,
      es: 'Pasarela conceptual entre fuentes y aplicaciones; conexiones sin verificar',
      en: 'Conceptual gateway between sources and applications; connections unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'HUB concept / concepto',
    },
    {
      id: 'MR30-SENSE-001',
      name: 'SENSE',
      file: 'sense-measurement-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1704,
      es: 'Ecosistema conceptual de sensores; medidas y calibración sin verificar',
      en: 'Conceptual sensor ecosystem; measurements and calibration unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'SENSE concept / concepto',
    },
    {
      id: 'MR30-WATCH-001',
      name: 'WATCH',
      file: 'watch-monitoring-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1616,
      es: 'Flujo conceptual de vigilancia; conectividad y notificaciones sin verificar',
      en: 'Conceptual monitoring workflow; connectivity and notifications unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'WATCH concept / concepto',
    },
    {
      id: 'MR30-WEATHER-001',
      name: 'WEATHER',
      file: 'weather-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1568,
      es: 'Información meteorológica conceptual con datos ilustrativos, sin proveedor contratado',
      en: 'Conceptual weather information using illustrative data, without a contracted provider',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'WEATHER concept / concepto',
    },
    {
      id: 'MR30-DISPLAY-001',
      name: 'DISPLAY',
      file: 'display-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1585,
      es: 'Función conceptual de pantalla; hardware y prestaciones no definidos',
      en: 'Conceptual display role; hardware and performance not defined',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'DISPLAY concept / concepto',
    },
    {
      id: 'MR30-PILOT-001',
      name: 'PILOT',
      file: 'pilot-supervision-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1766,
      es: 'Concepto de gobierno supervisado por una persona; seguridad bloqueada y sin control remoto',
      en: 'Concept of human-supervised steering; safety blocked and no remote control',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'PILOT concept / concepto',
    },
    {
      id: 'MR30-FLEET-001',
      name: 'FLEET',
      file: 'fleet-boundaries-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 1620,
      es: 'Información conceptual de flota en solo lectura con separación prevista de organizaciones; no implementada',
      en: 'Conceptual read-only fleet information with intended organization separation; not implemented',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'FLEET concept / concepto',
    },
    {
      id: 'MR30-AIS-001',
      name: 'AIS receive-only concept / Concepto AIS de solo recepción',
      file: 'ais-receive-concept.svg',
      classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540',
      bytes: 2023,
      es: 'Concepto AIS de solo recepción: emisiones externas, receptor y lista prevista; conexiones sin verificar',
      en: 'Receive-only AIS concept: external broadcasts, receiver and intended list; connections unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30',
      target: 'AIS receive-only boundary / Límite de solo recepción AIS',
    },
    {
      id: 'MR29-BRD-001',
      name: 'Identity / Identidad',
      file: 'marea-lockup-primary.svg',
      classification: 'BRAND · PROPOSED',
      dimensions: '704.83 × 200',
      bytes: 2016,
      es: 'Identidad propuesta MAREA',
      en: 'Proposed MAREA identity',
      provenance: 'MC-04 authored vector / Vector original MC-04',
      target: 'Identity / Identidad',
    },
    {
      id: 'MR29-COR-001',
      name: 'Marine horizon / Horizonte marino',
      file: 'corporate-horizon.svg',
      classification: 'CONCEPT',
      dimensions: '1600 × 900',
      bytes: 1183,
      es: 'Ilustración conceptual de un horizonte marino desde una embarcación',
      en: 'Concept illustration of a marine horizon from a vessel',
      provenance: 'MC-29 original vector / Vector original MC-29',
      target: 'Corporate hero / Portada corporativa',
    },
    {
      id: 'MR29-ECO-001',
      name: 'Ecosystem / Ecosistema',
      file: 'ecosystem-concept.svg',
      classification: 'DIAGRAM · CONCEPT',
      dimensions: '1200 × 720',
      bytes: 1703,
      es: 'Nueve familias propuestas alrededor de una embarcación, sin conexiones verificadas',
      en: 'Nine proposed families around a vessel, without verified connections',
      provenance: 'MC-29 original vector / Vector original MC-29',
      target: 'Ecosystem overview / Visión del ecosistema',
    },
  ];
}
