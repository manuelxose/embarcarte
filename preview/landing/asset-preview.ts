import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marea-asset-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="asset-review">
      <header>
        <p>MC-29 · INTERNAL REVIEW / REVISIÓN INTERNA</p>
        <h1>MAREA · Proposed / Propuesta</h1>
        <p>Conceptual artwork only. Trademark clearance and publication are not granted.</p>
        <p>Ilustraciones conceptuales. La marca y su publicación no están autorizadas.</p>
      </header>
      @for (asset of assets; track asset.id) {
        <article>
          <h2>{{ asset.id }} · {{ asset.name }}</h2>
          <img [src]="'/mc29-assets/' + asset.file" [alt]="asset.es + ' / ' + asset.en" />
          <p>CONCEPTO / CONCEPT · {{ asset.es }} / {{ asset.en }}</p>
          @if (asset.id === 'MR30-PILOT-001') {
            <ul>
              <li>Supervisión humana prevista / Human supervision intended.</li>
              <li>Seguridad y controles: BLOQUEADOS / Safety and controls: BLOCKED.</li>
              <li>Sin gobierno remoto / No remote helm.</li>
            </ul>
          }
          @if (asset.id === 'MR30-FLEET-001') {
            <ul>
              <li>Dos organizaciones separadas en el concepto / Two organizations separated in the concept.</li>
              <li>Separación no verificada / Isolation unverified.</li>
              <li>Información de solo lectura prevista; no implementada / Intended read-only information; not implemented.</li>
            </ul>
          }
          @if (asset.id === 'MR30-AIS-001') {
            <p>Concepto / Concept · AIS · SOLO RECEPCIÓN / RECEIVE ONLY</p>
            <ol>
              <li>Emisiones AIS externas / External AIS broadcasts.</li>
              <li>Recepción y procesamiento previstos / Intended reception and processing: DEFINED_NOT_TESTED.</li>
              <li>Lista de blancos prevista / Intended target list: DEFINED_NOT_TESTED.</li>
            </ol>
            <p>Emisiones → receptor / Broadcasts → receiver: DEFINED_NOT_TESTED.</p>
            <p>Receptor → lista / Receiver → target list: DEFINED_NOT_TESTED; compatibilidad / compatibility: unverified.</p>
            <p>Transmisión AIS: NOT_SUPPORTED. Licencia del decodificador / Decoder licence: BLOCKED (DEC-04).</p>
            <p>Fuente / Source: docs/marea/catalog/data/catalog-projection.json#AIS; docs/marea/compliance/MC-02-BLOCKERS-AND-DECISIONS.md.</p>
          }
          @if (asset.id === 'MR29-ECO-001') {
            <p>
              Familias propuestas / Proposed families: NAV, HUB, AIS, PILOT, SENSE, WATCH, DISPLAY,
              WEATHER, FLEET.
            </p>
            <p>
              Concepto: las conexiones y compatibilidades no están verificadas. / Concept:
              connections and compatibility are not verified.
            </p>
          }
          <dl>
            <dt>Class / Clase</dt>
            <dd>{{ asset.classification }}</dd>
            <dt>Dimensions / Dimensiones</dt>
            <dd>{{ asset.dimensions }}</dd>
            <dt>Format / Formato</dt>
            <dd>SVG · {{ asset.bytes }} bytes</dd>
            <dt>Alt ES</dt>
            <dd>{{ asset.es }}</dd>
            <dt>Alt EN</dt>
            <dd>{{ asset.en }}</dd>
            <dt>Provenance / Procedencia</dt>
            <dd>{{ asset.provenance }}</dd>
            <dt>Rights / Derechos</dt>
            <dd>Internal only; clearance pending / Solo interno; derechos pendientes</dd>
            <dt>Review / Revisión</dt>
            <dd>Pending independent review / Pendiente de revisión independiente</dd>
            <dt>Decision evidence / Evidencia de decisión</dt>
            <dd>
              None recorded; neither accepted nor rejected / Sin registrar; ni aceptado ni rechazado
            </dd>
            <dt>Target / Destino</dt>
            <dd>{{ asset.target }}</dd>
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
      grid-template-columns: minmax(8rem, 13rem) 1fr;
      gap: 0.5rem 1rem;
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
  readonly assets = [
    {
      id: 'MR30-NAV-001', name: 'NAV', file: 'nav-navigation-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1605,
      es: 'Entorno conceptual de navegación; no representa cartas autorizadas ni software certificado',
      en: 'Conceptual navigation environment; not licensed charts or certified software',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'NAV concept / concepto',
    },
    {
      id: 'MR30-HUB-001', name: 'HUB', file: 'hub-gateway-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1694,
      es: 'Pasarela conceptual entre fuentes y aplicaciones; conexiones sin verificar',
      en: 'Conceptual gateway between sources and applications; connections unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'HUB concept / concepto',
    },
    {
      id: 'MR30-SENSE-001', name: 'SENSE', file: 'sense-measurement-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1704,
      es: 'Ecosistema conceptual de sensores; medidas y calibración sin verificar',
      en: 'Conceptual sensor ecosystem; measurements and calibration unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'SENSE concept / concepto',
    },
    {
      id: 'MR30-WATCH-001', name: 'WATCH', file: 'watch-monitoring-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1616,
      es: 'Flujo conceptual de vigilancia; conectividad y notificaciones sin verificar',
      en: 'Conceptual monitoring workflow; connectivity and notifications unverified',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'WATCH concept / concepto',
    },
    {
      id: 'MR30-WEATHER-001', name: 'WEATHER', file: 'weather-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1568,
      es: 'Información meteorológica conceptual con datos ilustrativos, sin proveedor contratado',
      en: 'Conceptual weather information using illustrative data, without a contracted provider',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'WEATHER concept / concepto',
    },
    {
      id: 'MR30-DISPLAY-001', name: 'DISPLAY', file: 'display-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1585,
      es: 'Función conceptual de pantalla; hardware y prestaciones no definidos',
      en: 'Conceptual display role; hardware and performance not defined',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'DISPLAY concept / concepto',
    },
    {
      id: 'MR30-PILOT-001', name: 'PILOT', file: 'pilot-supervision-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1766,
      es: 'Concepto de gobierno supervisado por una persona; seguridad bloqueada y sin control remoto',
      en: 'Concept of human-supervised steering; safety blocked and no remote control',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'PILOT concept / concepto',
    },
    {
      id: 'MR30-FLEET-001', name: 'FLEET', file: 'fleet-boundaries-concept.svg', classification: 'DIAGRAM — CONCEPT',
      dimensions: '960 × 540', bytes: 1620,
      es: 'Información conceptual de flota en solo lectura con separación prevista de organizaciones; no implementada',
      en: 'Conceptual read-only fleet information with intended organization separation; not implemented',
      provenance: 'MC-30 locally authored vector / Vector original MC-30', target: 'FLEET concept / concepto',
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
