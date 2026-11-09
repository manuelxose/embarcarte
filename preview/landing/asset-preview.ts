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
          <img [src]="'/mc29-assets/' + asset.file" [alt]="asset.es" />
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
