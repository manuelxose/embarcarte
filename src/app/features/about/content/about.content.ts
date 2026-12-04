import type { LocalizedContent } from '../../../shared/models/localized';
import type { IconName } from '../../../shared/ui/icon';

interface AboutSection {
  readonly heading: string;
  readonly text: string;
  readonly icon: IconName;
}

export interface AboutContent {
  readonly eyebrow: string;
  readonly heading: readonly string[];
  readonly headingEm?: string;
  readonly lead: string;
  readonly workEyebrow: string;
  readonly sections: readonly AboutSection[];
  readonly manifestoEyebrow: string;
  readonly manifestoHeading: readonly string[];
  readonly manifestoHeadingEm?: string;
  readonly manifestoText: string;
  readonly manifestoCta: string;
  readonly seo: { readonly title: string; readonly description: string };
}

export const ABOUT_PAGE: LocalizedContent<AboutContent> = {
  es: {
    eyebrow: 'Nosotros',
    heading: ['Más conexión con tu barco.'],
    headingEm: 'Menos límites.',
    lead:
      'En Embarcarte creemos que la tecnología náutica debe ayudarte a navegar, no complicarte la vida. Unimos ' +
      'desarrollo técnico, pasión por el mar y servicios pensados desde la experiencia real a bordo.',
    workEyebrow: 'Cómo trabajamos',
    sections: [
      {
        heading: 'Probado antes de llegar al agua',
        text: 'Cada sistema se prueba primero en tierra, simulando situaciones reales de navegación y posibles fallos. Solo después lo llevamos al barco, para reducir sorpresas en el agua.',
        icon: 'shield',
      },
      {
        heading: 'Abierto y sin ataduras',
        text: 'Trabajamos con equipos de distintos fabricantes para que tu inversión no dependa de una sola marca y puedas renovar tu barco por partes.',
        icon: 'layers',
      },
      {
        heading: 'Experiencia en el mar',
        text: 'Además de la tecnología, organizamos experiencias en el mar y trasladamos embarcaciones entre puertos, con planificación cuidada y comunicación clara.',
        icon: 'sail',
      },
    ],
    manifestoEyebrow: 'Nuestra filosofía',
    manifestoHeading: ['La mejor tecnología', 'es la que te deja'],
    manifestoHeadingEm: 'mirar al horizonte.',
    manifestoText: 'Diseñamos para conectar sistemas, compartir conocimiento y dar más control a quienes navegan.',
    manifestoCta: 'Hablemos',
    seo: {
      title: 'Sobre Embarcarte',
      description:
        'Embarcarte une tecnología náutica abierta, experiencias en el mar y traslados de embarcaciones, con servicios pensados desde la experiencia real a bordo.',
    },
  },
  en: {
    eyebrow: 'About us',
    heading: ['More connection with your boat.'],
    headingEm: 'Fewer limits.',
    lead:
      'We combine technical development, a passion for the sea and services informed by life on board.',
    workEyebrow: 'How we work',
    sections: [
      {
        heading: 'Tested before it reaches the water',
        text: 'Every system is first tested ashore, simulating real sailing situations and possible faults. Only then do we take it on board, to reduce surprises at sea.',
        icon: 'shield',
      },
      {
        heading: 'Open, with no strings attached',
        text: 'We work with equipment from different manufacturers so your investment does not depend on a single brand and you can upgrade your boat step by step.',
        icon: 'layers',
      },
      {
        heading: 'Experience at sea',
        text: 'Beyond technology, we arrange marine experiences and boat deliveries between ports, with careful planning and clear communication.',
        icon: 'sail',
      },
    ],
    manifestoEyebrow: 'Our philosophy',
    manifestoHeading: ['The best technology', 'is the one that lets you'],
    manifestoHeadingEm: 'look at the horizon.',
    manifestoText:
      'We design to connect systems, share knowledge and give more control to those who sail.',
    manifestoCta: 'Get in touch',
    seo: {
      title: 'More connection with your boat',
      description:
        'We combine technical development, a passion for the sea and services informed by life on board.',
    },
  },
};
