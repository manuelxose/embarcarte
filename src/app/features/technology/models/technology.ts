import type { LocalizedContent } from '../../../shared/models/localized';
import { TECHNOLOGY_EN } from '../content/technology.en';
import { TECHNOLOGY_ES } from '../content/technology.es';

export type TechnologyKind = 'Software' | 'Hardware';

/**
 * Technical classification. It is not translated: it identifies what the module
 * is, and it is the same in both locales.
 */
const TECHNOLOGY_IDENTITY = {
  'embarcarte-core': 'Hardware',
  navegador: 'Software',
  'piloto-automatico': 'Hardware',
} as const satisfies Record<string, TechnologyKind>;

/** Stable, language-independent identifier: the slug is public and identical in both locales. */
export type TechnologySlug = keyof typeof TECHNOLOGY_IDENTITY;

/**
 * Former pages that were modules, not final products: they answer 301 to the product
 * that now includes them (null = the technology index).
 */
export const RETIRED_TECHNOLOGY: Readonly<Record<string, TechnologySlug | null>> = {
  hub: 'embarcarte-core',
  'pasarela-sensores': 'embarcarte-core',
  cartografia: 'navegador',
  simulacion: null,
};

export interface TechnologySpec {
  readonly label: string;
  readonly value: string;
}

/** Text that changes with the language. Every module is published in both locales. */
export interface TechnologyContent {
  readonly name: string;
  readonly description: string;
  readonly features: readonly string[];
  readonly tagline?: string;
  readonly specs?: readonly TechnologySpec[];
  readonly audience?: string;
  /** Development stage, shown instead of a shop link: the module is not for sale yet. */
  readonly status?: string;
  /** Brand for structured data; defaults to Embarcarte. */
  readonly brand?: string;
}

export interface TechnologyProduct {
  readonly id: TechnologySlug;
  readonly slug: TechnologySlug;
  readonly kind: TechnologyKind;
  readonly content: LocalizedContent<TechnologyContent>;
}

export const TECHNOLOGY: readonly TechnologyProduct[] = (Object.keys(TECHNOLOGY_IDENTITY) as TechnologySlug[]).map((slug) => ({
  id: slug,
  slug,
  kind: TECHNOLOGY_IDENTITY[slug],
  content: { es: TECHNOLOGY_ES[slug], en: TECHNOLOGY_EN[slug] },
}));

export const findTechnology = (slug: string): TechnologyProduct | undefined =>
  TECHNOLOGY.find((product) => product.slug === slug);
