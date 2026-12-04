import type { LocalizedContent } from '../../../shared/models/localized';
import type { IconName } from '../../../shared/ui/icon';

export interface ServiceItem {
  readonly title: string;
  readonly text: string;
  readonly icon: IconName;
}

/**
 * Service blocks, in the published order: both locales cover the same four
 * services. The English list used to publish three, so the page showed one
 * block fewer than the Spanish one.
 */
export const SERVICES: LocalizedContent<readonly ServiceItem[]> = {
  es: [
    {
      title: 'Integración de electrónica',
      text: 'Unificamos instrumentos, GPS, AIS y sensores de distintas marcas en un único sistema abierto.',
      icon: 'layers',
    },
    {
      title: 'Instalación a bordo',
      text: 'Montaje, cableado, alimentación protegida y puesta en marcha del equipo en tu embarcación.',
      icon: 'wrench',
    },
    {
      title: 'Desarrollo a medida',
      text: 'Paneles, integraciones y hardware específico para flotas, chárter, escuelas o proyectos de I+D.',
      icon: 'code',
    },
    {
      title: 'Soporte y mantenimiento',
      text: 'Actualizaciones, diagnóstico remoto cuando hay conexión y asistencia antes de cada temporada.',
      icon: 'support',
    },
  ],
  en: [
    {
      title: 'Electronic integration',
      text: 'We unify instruments, GPS, AIS and sensors from different brands into a single open system.',
      icon: 'layers',
    },
    {
      title: 'Onboard installation',
      text: 'Mounting, wiring, protected power and commissioning adapted to your boat.',
      icon: 'wrench',
    },
    {
      title: 'Custom development',
      text: 'Displays, integrations and hardware for fleets, charter, schools and research projects.',
      icon: 'code',
    },
    {
      title: 'Support and maintenance',
      text: 'Updates, diagnostics when connected and technical assistance.',
      icon: 'support',
    },
  ],
};

export interface ServicesPageContent {
  readonly eyebrow: string;
  readonly heading: readonly string[];
  readonly headingEm?: string;
  readonly lead: string;
  readonly processEyebrow: string;
  readonly steps: readonly string[];
  readonly cta: string;
  readonly imageAlt: string;
  readonly ctaHeading: string;
  readonly ctaText: string;
  readonly seo: { readonly title: string; readonly description: string };
}

export const SERVICES_PAGE: LocalizedContent<ServicesPageContent> = {
  es: {
    eyebrow: 'Instalación y soporte',
    heading: ['De la idea'],
    headingEm: 'al barco navegando.',
    lead: 'Diseñamos, instalamos y mantenemos el sistema de navegación de tu embarcación.',
    processEyebrow: 'El proceso',
    steps: [
      'Diagnóstico: revisamos tu embarcación, la electrónica actual y cómo navegas.',
      'Propuesta: presupuesto cerrado con equipos, instalación y plazos.',
      'Instalación: montamos, configuramos y probamos el sistema contigo a bordo.',
      'Soporte: actualizaciones y asistencia para que siga funcionando cada temporada.',
    ],
    cta: 'Solicitar diagnóstico',
    imageAlt: 'Yate amarrado en puerto',
    ctaHeading: '¿Hablamos de tu barco?',
    ctaText: 'Cuéntanos qué llevas a bordo y qué te gustaría mejorar. Te proponemos el siguiente paso.',
    seo: {
      title: 'Instalación e integración de electrónica náutica',
      description:
        'Integramos tus instrumentos, instalamos la electrónica a bordo, desarrollamos soluciones a medida y te damos soporte cada temporada.',
    },
  },
  en: {
    eyebrow: 'Installation and support',
    heading: ['From the idea'],
    headingEm: 'to your boat.',
    lead: 'We design, install and maintain navigation systems for your vessel.',
    processEyebrow: 'The process',
    steps: [
      'Assessment: we review the boat, existing electronics and how you sail.',
      'Proposal: a quote with equipment, installation and timing.',
      'Installation: we install, configure and test the system on board.',
      'Support: updates and assistance each season.',
    ],
    cta: 'Request an assessment',
    imageAlt: 'Yacht moored in a marina',
    ctaHeading: 'Shall we talk about your boat?',
    ctaText: 'Tell us what you have on board and what you would like to improve. We will suggest the next step.',
    seo: {
      title: 'Marine electronics installation and integration',
      description:
        'We integrate your instruments, install electronics on board, build tailored solutions and support you every season.',
    },
  },
};
