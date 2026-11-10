import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const reviewedContent = {
  'MR31-REFIT-001': {
    article:
      'Refit de velero / Sailing refit Illustrative sailing vessel with proposed navigation and sensor areas; connections unverified. CONCEPTO / CONCEPT · No es un plano de instalación. / Not an installation plan. NAV: información de navegación prevista; DISPLAY: presentación propuesta. / NAV: intended navigation information; DISPLAY: proposed presentation. SENSE: mediciones propuestas; HUB: posible distribución de datos hacia aplicaciones. Sentido conceptual: sensores → HUB → pantalla; ninguna conexión está verificada. / SENSE: proposed measurements; HUB: possible distribution to applications. Conceptual direction: sensors → HUB → display; no connection is verified. AIS solo recepción. PILOT requiere supervisión; seguridad y controles bloqueados. Hardware, cableado, compatibilidad y emplazamientos sin verificar. / AIS receive-only. PILOT requires supervision; safety and controls are blocked. Hardware, wiring, compatibility and positions are unverified.',
    svg: [
      'CONCEPT — sailing vessel refit',
      'Illustrative sailboat with a proposed navigation area and sensor locations. Connections and hardware are not verified.',
      'NAV / DISPLAY',
      'SENSE / HUB',
      'Proposed / propuesto',
      'CONCEPT',
      'Instalación ilustrativa; integración sin verificar',
      'Illustrative installation; integration unverified',
    ],
  },
  'MR31-WORKFLOW-001': {
    article:
      'Evaluación profesional / Professional assessment Conceptual assessment, design and review of a possible refit. CONCEPTO / CONCEPT · No existe una red de instaladores aprobada ni un servicio certificado. / No approved installer network or certified service exists. Recoger requisitos y contexto de la embarcación. / Gather vessel context and requirements. Identificar compatibilidades pendientes y solicitar verificación especialista. / Triage unverified compatibility and seek specialist verification. Revisar alcance y evidencia; preparar técnicamente solo si existen las aprobaciones necesarias. / Review scope and evidence; prepare technically only if necessary approvals exist. Sin aprobaciones, quedan bloqueados la instalación y los resultados comerciales. / Without approvals, installation and commercial outcomes remain blocked.',
    svg: [
      'CONCEPT — installer workflow',
      'Proposed assessment, compatibility triage and evidence review; technical preparation depends on approvals. No approved installation or certification is implied.',
      'CONCEPT',
      'Evaluar / Assess',
      'Compatibilidad / Triage',
      'Evidencia / Evidence',
      'Flujo propuesto; no es un servicio aprobado',
      'Proposed workflow; not an approved service',
    ],
  },
  'MR31-CAMPAIGN-001': {
    article:
      'CONCEPTO EDITORIAL / EDITORIAL CONCEPT · INTERNO / INTERNAL Entender antes de integrar. Understand before integrating. Para propietarios y profesionales: un punto de partida para conversar sobre información a bordo y límites aún por verificar. / For owners and professionals: a starting point for discussing onboard information and limits still to be verified. Concept illustration of a sailing vessel on the horizon.',
    svg: [
      'CONCEPT — editorial campaign composition',
      'Sailing vessel on an abstract horizon, framed by an illustrative navigation arc. Internal editorial concept, not navigation data.',
      'CONCEPT',
    ],
  },
};

const reviewedMetadata = {
  'MR31-REFIT-001': [
    'installation',
    'DIAGRAM',
    'preview/landing/assets/mc31-sailing-refit-concept.svg',
    'docs/marea/catalog/data/catalog-projection.json',
    'Concept; installation and connections unverified',
    'Installation scenario',
    'Velero ilustrativo con zonas propuestas de navegación y sensores; conexiones sin verificar',
    'Illustrative sailing vessel with proposed navigation and sensor areas; connections unverified.',
  ],
  'MR31-WORKFLOW-001': [
    'professional',
    'DIAGRAM',
    'preview/landing/assets/mc31-installer-workflow-concept.svg',
    'docs/marea/assets/MC31-SCOPE.md',
    'Proposed workflow; not an approved service',
    'Professional workflow',
    'Esquema conceptual de evaluación, diseño y revisión de un posible refit',
    'Conceptual assessment, design and review of a possible refit.',
  ],
  'MR31-CAMPAIGN-001': [
    'campaign',
    'CONCEPT',
    'preview/landing/assets/mc31-editorial-campaign-concept.svg',
    'docs/marea/assets/MC31-SCOPE.md',
    'Internal editorial concept; publication not authorized',
    'Internal editorial composition',
    'Ilustración conceptual de un velero en el horizonte',
    'Concept illustration of a sailing vessel on the horizon.',
  ],
};

export function validateMC31Metadata(asset) {
  assert(Object.hasOwn(reviewedMetadata, asset.id), `${asset.id}: unknown asset`);
  const expected = reviewedMetadata[asset.id];
  assert(expected, `${asset.id}: unknown asset`);
  assert.equal(
    asset.path,
    `preview/landing/assets/${asset.slug}.svg`,
    `${asset.id}: slug and path disagree`,
  );
  const fields = [
    'id',
    'slug',
    'author',
    'optimization',
    'decision_evidence',
    'category',
    'classification',
    'status',
    'path',
    'format',
    'width',
    'height',
    'bytes',
    'sha256',
    'alt_es',
    'alt_en',
    'provenance',
    'license',
    'target',
    'reviewer',
    'technical_source',
    'concept_disclosure',
  ];
  if (asset.id === 'MR31-CAMPAIGN-001') {
    fields.push('composition_source');
    assert.equal(
      asset.composition_source,
      'preview/landing/asset-preview.ts#mc31-campaign',
      `${asset.id}: unreviewed metadata composition_source`,
    );
  }
  assert.deepEqual(
    Object.keys(asset).sort(),
    fields.sort(),
    `${asset.id}: unreviewed metadata fields`,
  );
  for (const [index, field] of [
    'category',
    'classification',
    'path',
    'technical_source',
    'concept_disclosure',
    'target',
    'alt_es',
    'alt_en',
  ].entries()) {
    assert.equal(asset[field], expected[index], `${asset.id}: unreviewed metadata ${field}`);
  }
  assert.equal(
    asset.provenance,
    'Locally authored vector; no external provider',
    `${asset.id}: unreviewed metadata provenance`,
  );
  for (const [field, value] of Object.entries({
    author: 'MC-31 local vector',
    optimization: 'Authored SVG',
    decision_evidence: 'Independent review pending',
    license: 'Internal review only; rights not cleared',
  }))
    assert.equal(asset[field], value, `${asset.id}: unreviewed metadata ${field}`);
}

export function validateMC31Evidence(path, content) {
  const reviewed = {
    'src/app/marea-catalog/content/nav.ts':
      '4572817f8910f868a4974c7d42c55aa0376aaab26dba4aab360f25ab9884ec6c',
    'src/app/marea-catalog/content/ais.ts':
      'fc13e36f89554ac40752148d1eda3971b46a89debc19e6e78a27eb15c5282748',
    'docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md':
      '4957f1a9069881379c11c80bb98694a7021f16223cf7a87f0e26900e2a343822',
    'src/app/marea-catalog/content/hub.ts':
      '494be4afc8e7267ee8be71f45743b1ba0cc2e1eb06dce8c708b6a0b507636028',
    'docs/marea/assets/MC31-SCOPE.md':
      'fa02a7d3c3374762ba1e775990836a5e3caab9321daee4082316f22d318d90d5',
  };
  assert(reviewed[path], `${path}: unregistered evidence`);
  assert.equal(
    createHash('sha256').update(content).digest('hex'),
    reviewed[path],
    `${path}: evidence changed; review required`,
  );
}

// Structure and geometry need a fresh review even when visible words are unchanged.
const reviewedStructure = {
  'MR31-REFIT-001': [
    '70b4d155800bba10d018aee04427feab5ba273b934971870235f260a9274dd0f',
    'f4ff65356f061ab7d85c414381ddaf057fc3d4bfd05b83ac7f2149857666dc81',
  ],
  'MR31-WORKFLOW-001': [
    'b47b3c02cc131799a1a997248a933fd2c59c4ab0f978b9fb51812a28ff697be1',
    '5b780edff13b982477865c597501d737b8247caf4561f97f4960efc60fcf8346',
  ],
  'MR31-CAMPAIGN-001': [
    '50e23c45d4e6d996509ff0d1b8de0af269606172ec795a73c793ffa57daf7a41',
    'a913bc112fba6a15d57a324ef9b9d4edfa4c1e23ae5e31b9b31286e230ae8980',
  ],
};

export function validateMC31Content(assetId, article, svg) {
  assert(Object.hasOwn(reviewedContent, assetId), `${assetId}: unknown asset`);
  const expected = reviewedContent[assetId];
  assert(expected, `${assetId}: unknown asset`);
  assert.equal(
    article
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
    expected.article,
    `${assetId}: unreviewed HTML content`,
  );
  const labels = [
    ...svg.matchAll(/<(?:title|desc|text)\b[^>]*>([\s\S]*?)<\/(?:title|desc|text)>/g),
  ].map((match) => match[1]);
  assert.deepEqual(labels, expected.svg, `${assetId}: unreviewed SVG content`);
  for (const [index, markup] of [article, svg].entries()) {
    assert.equal(
      createHash('sha256').update(markup).digest('hex'),
      reviewedStructure[assetId][index],
      `${assetId}: unreviewed markup structure`,
    );
  }
}

// Reviewed conceptual relationships; these are not evidence of an installed system.
const MC31_RELATIONSHIPS = {
  'MR31-REFIT-001': [
    {
      source: 'NAV concept',
      destination: 'navigation information',
      type: 'illustrate',
      status: 'PROPOSED',
      evidence: 'src/app/marea-catalog/content/nav.ts',
      limitation: 'No licensed charts or production software are depicted.',
      svg: 'NAV / DISPLAY',
      html_es: 'NAV: información de navegación prevista; DISPLAY: presentación propuesta.',
      html_en: 'NAV: intended navigation information; DISPLAY: proposed presentation.',
    },
    {
      source: 'illustrative navigation view',
      destination: 'DISPLAY concept',
      type: 'present',
      status: 'PROPOSED',
      evidence: 'docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md',
      limitation: 'No hardware specifications or PILOT control authority are established.',
      svg: 'NAV / DISPLAY',
      html_es: 'NAV: información de navegación prevista; DISPLAY: presentación propuesta.',
      html_en: 'NAV: intended navigation information; DISPLAY: proposed presentation.',
    },
    {
      source: 'external AIS broadcasts',
      destination: 'AIS receiver',
      type: 'receive',
      status: 'DEFINED_NOT_TESTED',
      evidence: 'src/app/marea-catalog/content/ais.ts',
      limitation:
        'Receive only; AIS transmission is not supported and decoder licence remains blocked.',
      svg: 'NOT_DEPICTED',
      html_es: 'AIS solo recepción.',
      html_en: 'AIS receive-only.',
    },
    {
      source: 'supervised operator',
      destination: 'conceptual steering system',
      type: 'supervise',
      status: 'PROPOSED',
      evidence: 'docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md',
      limitation: 'Safety is blocked; no autonomous or remote helm control is available.',
      svg: 'NOT_DEPICTED',
      html_es: 'PILOT requiere supervisión; seguridad y controles bloqueados.',
      html_en: 'PILOT requires supervision; safety and controls are blocked.',
    },
    {
      source: 'sensors',
      destination: 'HUB',
      type: 'conceptual data flow',
      status: 'PROPOSED',
      evidence: 'src/app/marea-catalog/content/hub.ts',
      limitation: 'Connections, protocols and compatibility are not tested.',
      svg: 'SENSE / HUB',
      html_es: 'sensores → HUB → pantalla; ninguna conexión está verificada.',
      html_en: 'sensors → HUB → display; no connection is verified.',
    },
    {
      source: 'HUB',
      destination: 'display',
      type: 'conceptual data flow',
      status: 'PROPOSED',
      evidence: 'src/app/marea-catalog/content/hub.ts',
      limitation: 'Connections, protocols and compatibility are not tested.',
      svg: 'NAV / DISPLAY',
      html_es: 'sensores → HUB → pantalla; ninguna conexión está verificada.',
      html_en: 'sensors → HUB → display; no connection is verified.',
    },
  ],
  'MR31-WORKFLOW-001': [
    {
      source: 'assessment',
      destination: 'compatibility triage',
      type: 'proposed workflow',
      status: 'PROPOSED',
      evidence: 'docs/marea/assets/MC31-SCOPE.md',
      limitation: 'No approved installation or certified service.',
      svg: ['Evaluar / Assess', 'Compatibilidad / Triage'],
      html_es: [
        'Recoger requisitos y contexto de la embarcación.',
        'Identificar compatibilidades pendientes y solicitar verificación especialista.',
      ],
      html_en: [
        'Gather vessel context and requirements.',
        'Triage unverified compatibility and seek specialist verification.',
      ],
    },
    {
      source: 'compatibility triage',
      destination: 'evidence review',
      type: 'proposed workflow',
      status: 'PROPOSED',
      evidence: 'docs/marea/assets/MC31-SCOPE.md',
      limitation: 'No approved installation or certified service.',
      svg: ['Compatibilidad / Triage', 'Evidencia / Evidence'],
      html_es: [
        'Identificar compatibilidades pendientes y solicitar verificación especialista.',
        'Revisar alcance y evidencia; preparar técnicamente solo si existen las aprobaciones necesarias.',
      ],
      html_en: [
        'Triage unverified compatibility and seek specialist verification.',
        'Review scope and evidence; prepare technically only if necessary approvals exist.',
      ],
    },
  ],
  'MR31-CAMPAIGN-001': [
    {
      source: 'editorial illustration',
      destination: 'discussion',
      type: 'conceptual purpose',
      status: 'PROPOSED',
      evidence: 'docs/marea/assets/MC31-SCOPE.md',
      limitation: 'Internal concept; publication and availability are not authorized.',
      svg: 'CONCEPT',
      html_es:
        'un punto de partida para conversar sobre información a bordo y límites aún por verificar.',
      html_en:
        'a starting point for discussing onboard information and limits still to be verified.',
    },
  ],
};

export function validateMC31Relationships(assetId, relationships) {
  assert(Object.hasOwn(MC31_RELATIONSHIPS, assetId), `${assetId}: unknown asset`);
  const expected = MC31_RELATIONSHIPS[assetId];
  assert(expected, `${assetId}: unknown asset`);
  assert(Array.isArray(relationships), `${assetId}: relationships required`);
  assert.equal(relationships.length, expected.length, `${assetId}: relationship count`);
  for (const [index, relationship] of relationships.entries()) {
    const reviewed = expected[index];
    for (const field of [
      'source',
      'destination',
      'type',
      'status',
      'evidence',
      'limitation',
      'svg',
      'html_es',
      'html_en',
    ]) {
      assert.deepEqual(
        relationship[field],
        reviewed[field],
        `${assetId}: unsupported relationship ${field}`,
      );
    }
    for (const label of [relationship.svg].flat())
      if (label !== 'NOT_DEPICTED')
        assert(reviewedContent[assetId].svg.includes(label), `${assetId}: missing SVG claim`);
    for (const field of ['html_es', 'html_en'])
      for (const claim of [relationship[field]].flat())
        assert(
          reviewedContent[assetId].article.includes(claim),
          `${assetId}: missing ${field} claim`,
        );
    assert.deepEqual(
      Object.keys(relationship).sort(),
      Object.keys(reviewed).sort(),
      `${assetId}: relationship fields`,
    );
  }
}
