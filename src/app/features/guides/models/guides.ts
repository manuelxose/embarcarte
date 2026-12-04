import type { LocalizedContent } from '../../../shared/models/localized';
import { GUIDE_EXTRAS } from '../content/guide-extras';
import { GUIDES_EN } from '../content/guides.en';
import { GUIDES_ES } from '../content/guides.es';

/**
 * Public guide slugs. They are the stable identity of a guide in both locales:
 * English pages keep the Spanish slug (`/en/guides/que-es-signal-k`) because
 * translated slugs need a redirect strategy that this milestone does not own.
 */
export const GUIDE_SLUGS = [
  'que-es-signal-k',
  'cartas-nauticas-sin-internet',
  'ais-barcos-receptor',
  'nmea-0183-nmea-2000',
  'anemometro-veleta-barco',
  'piloto-automatico-vela',
  'raspberry-pi-navegacion',
  'red-wifi-barco',
  'gps-ais-instrumentos-barco',
  'electronica-nautica-abierta',
  'elegir-plotter-nautico-tablet',
  'conectar-gps-signalk',
  'alimentacion-raspberry-pi-barco',
  'instalar-antena-ais-velero',
  'sensor-viento-nmea-2000',
  'diagnosticar-sensor-viento',
  'calibrar-veleta-velero',
  'cartas-mbtiles-navegacion',
  'cartas-s57-s63-diferencias',
  'actualizar-cartas-nauticas-offline',
  'alarma-ais-cpa-tcpa',
  'ais-sdr-receptor-barco',
  'integrar-sonda-signalk',
  'velocidad-sobre-agua-sobre-fondo',
  'red-nmea-2000-componentes',
  'nmea-0183-a-signalk',
  'piloto-automatico-perdida-senal',
  'planificar-traslado-velero',
  'preparar-barco-traslado-maritimo',
  'mantenimiento-electronica-nautica',
] as const;

export type GuideSlug = (typeof GUIDE_SLUGS)[number];

/** `[heading, paragraph]`, the shape the guide data has always used. */
export type GuideSection = readonly [heading: string, text: string];

export interface GuideText {
  readonly title: string;
  readonly description: string;
  readonly sections: readonly GuideSection[];
}

export interface GuideSource {
  readonly label: string;
  readonly url: string;
}

export interface GuideEntry extends GuideText {
  readonly slug: GuideSlug;
}

export interface GuideExtra {
  readonly es: readonly GuideSection[];
  readonly en: readonly GuideSection[];
  readonly sources?: readonly GuideSource[];
}

export interface Guide {
  readonly id: GuideSlug;
  readonly slug: GuideSlug;
  readonly content: LocalizedContent<GuideText>;
  /** Closing sections that only some guides have, in both languages. */
  readonly extra?: LocalizedContent<readonly GuideSection[]>;
  readonly sources?: readonly GuideSource[];
}

/** One entry per published guide, in publication order (used by prerendering too). */
export const GUIDES: readonly Guide[] = GUIDES_ES.map(({ slug, title, description, sections }) => {
  const extra = GUIDE_EXTRAS[slug];
  return {
    id: slug,
    slug,
    content: { es: { title, description, sections }, en: GUIDES_EN[slug] },
    ...(extra ? { extra: { es: extra.es, en: extra.en }, sources: extra.sources } : {}),
  };
});

export const findGuide = (slug: string): Guide | undefined => GUIDES.find((guide) => guide.slug === slug);

/** Topic of each guide: groups the list and picks related reading. */
export type GuideTopic = 'datos' | 'instrumentos' | 'cartas' | 'ais' | 'piloto' | 'travesias';

export const GUIDE_TOPICS: readonly GuideTopic[] = ['instrumentos', 'cartas', 'ais', 'datos', 'piloto', 'travesias'];

export const GUIDE_TOPIC: Record<GuideSlug, GuideTopic> = {
  'que-es-signal-k': 'datos',
  'cartas-nauticas-sin-internet': 'cartas',
  'ais-barcos-receptor': 'ais',
  'nmea-0183-nmea-2000': 'datos',
  'anemometro-veleta-barco': 'instrumentos',
  'piloto-automatico-vela': 'piloto',
  'raspberry-pi-navegacion': 'datos',
  'red-wifi-barco': 'datos',
  'gps-ais-instrumentos-barco': 'instrumentos',
  'electronica-nautica-abierta': 'datos',
  'elegir-plotter-nautico-tablet': 'cartas',
  'conectar-gps-signalk': 'datos',
  'alimentacion-raspberry-pi-barco': 'datos',
  'instalar-antena-ais-velero': 'ais',
  'sensor-viento-nmea-2000': 'instrumentos',
  'diagnosticar-sensor-viento': 'instrumentos',
  'calibrar-veleta-velero': 'instrumentos',
  'cartas-mbtiles-navegacion': 'cartas',
  'cartas-s57-s63-diferencias': 'cartas',
  'actualizar-cartas-nauticas-offline': 'cartas',
  'alarma-ais-cpa-tcpa': 'ais',
  'ais-sdr-receptor-barco': 'ais',
  'integrar-sonda-signalk': 'instrumentos',
  'velocidad-sobre-agua-sobre-fondo': 'instrumentos',
  'red-nmea-2000-componentes': 'datos',
  'nmea-0183-a-signalk': 'datos',
  'piloto-automatico-perdida-senal': 'piloto',
  'planificar-traslado-velero': 'travesias',
  'preparar-barco-traslado-maritimo': 'travesias',
  'mantenimiento-electronica-nautica': 'travesias',
};

/** Good first reads, shown large on the list page. */
export const FEATURED_GUIDES: readonly GuideSlug[] = [
  'electronica-nautica-abierta',
  'cartas-nauticas-sin-internet',
  'elegir-plotter-nautico-tablet',
];

/** Minutes to read at ~200 words per minute, never less than one. */
export const readingMinutes = (sections: readonly GuideSection[]): number =>
  Math.max(1, Math.round(sections.reduce((words, [h, t]) => words + `${h} ${t}`.split(/\s+/).length, 0) / 200));
