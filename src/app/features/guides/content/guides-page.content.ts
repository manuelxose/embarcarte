import type { LocalizedContent } from '../../../shared/models/localized';
import type { GuideTopic } from '../models/guides';

export interface GuidesPageContent {
  readonly listEyebrow: string;
  readonly listHeading: string;
  readonly listLead: string;
  readonly detailEyebrow: string;
  readonly backToList: string;
  readonly sourcesHeading: string;
  readonly asideHeading: string;
  readonly asideText: string;
  readonly asideCta: string;
  readonly topics: Record<GuideTopic, string>;
  readonly allTopics: string;
  readonly topicsLabel: string;
  readonly search: string;
  readonly searchPlaceholder: string;
  readonly featuredEyebrow: string;
  readonly featuredHeading: string;
  readonly allHeading: string;
  readonly minutes: string;
  readonly count: string;
  readonly noResults: string;
  readonly tocHeading: string;
  readonly relatedHeading: string;
  readonly listSeo: { readonly title: string; readonly description: string };
}

export const GUIDES_PAGE: LocalizedContent<GuidesPageContent> = {
  es: {
    listEyebrow: 'Aprende con Embarcarte',
    listHeading: 'Guías de tecnología y navegación náutica',
    listLead: 'Ideas prácticas para entender tus instrumentos y planificar una electrónica adaptada a tu barco.',
    detailEyebrow: 'Guías náuticas',
    backToList: 'Todas las guías',
    sourcesHeading: 'Fuentes y lecturas recomendadas',
    asideHeading: 'Tecnología para tu barco',
    asideText: 'Conoce Embarcarte Core, Navigator y Pilot, y consulta una solución para tu barco.',
    asideCta: 'Ver tecnología',
    topics: {
      instrumentos: 'Instrumentos',
      cartas: 'Cartas y navegación',
      ais: 'AIS y seguridad',
      datos: 'Datos y conectividad',
      piloto: 'Piloto automático',
      travesias: 'Travesías y mantenimiento',
    },
    allTopics: 'Todas',
    topicsLabel: 'Filtrar por tema',
    search: 'Buscar guías',
    searchPlaceholder: 'Por ejemplo, AIS, viento o cartas',
    featuredEyebrow: 'Para empezar',
    featuredHeading: 'Las guías más útiles si estás empezando',
    allHeading: 'Todas las guías',
    minutes: 'min de lectura',
    count: 'guías',
    noResults: 'No hay guías que coincidan con tu búsqueda.',
    tocHeading: 'En esta guía',
    relatedHeading: 'Sigue leyendo',
    listSeo: {
      title: 'Guías de navegación y electrónica náutica',
      description: 'Guías prácticas sobre instrumentos, navegación y tecnología náutica.',
    },
  },
  en: {
    listEyebrow: 'Learn with Embarcarte',
    listHeading: 'Marine technology and navigation guides',
    listLead: 'Practical information to understand your instruments and plan onboard electronics.',
    detailEyebrow: 'Marine guides',
    backToList: 'All guides',
    sourcesHeading: 'Sources and further reading',
    asideHeading: 'Technology for your boat',
    asideText: 'Discover Embarcarte Core, Navigator and Pilot, and ask about a solution for your boat.',
    asideCta: 'Explore technology',
    topics: {
      instrumentos: 'Instruments',
      cartas: 'Charts and navigation',
      ais: 'AIS and safety',
      datos: 'Data and connectivity',
      piloto: 'Autopilot',
      travesias: 'Passages and maintenance',
    },
    allTopics: 'All',
    topicsLabel: 'Filter by topic',
    search: 'Search guides',
    searchPlaceholder: 'For example, AIS, wind or charts',
    featuredEyebrow: 'Start here',
    featuredHeading: 'The most useful guides if you are getting started',
    allHeading: 'All guides',
    minutes: 'min read',
    count: 'guides',
    noResults: 'No guides match your search.',
    tocHeading: 'In this guide',
    relatedHeading: 'Keep reading',
    listSeo: {
      title: 'Marine navigation and electronics guides',
      description: 'Practical guides to marine instruments, navigation and technology.',
    },
  },
};
