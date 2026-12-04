import type { LocalizedContent } from '../../../shared/models/localized';
import type { IconName } from '../../../shared/ui/icon';
import type { Faq } from '../../home/content/home.content';

interface Benefit {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
}

export interface TechnologyPageContent {
  readonly eyebrow: string;
  /** One entry per rendered line; the second line is emphasised. */
  readonly heading: readonly [string, string];
  readonly lead: string;
  readonly coreCta: string;
  readonly demoCta: string;
  readonly heroAlt: string;
  readonly benefitsEyebrow: string;
  readonly benefitsHeading: string;
  readonly benefits: readonly Benefit[];
  readonly howEyebrow: string;
  readonly howHeading: string;
  readonly howNote: string;
  readonly how: readonly string[];
  readonly modulesEyebrow: string;
  readonly modulesHeading: string;
  readonly modulesNote: string;
  readonly kinds: { readonly Software: string; readonly Hardware: string };
  readonly whyEyebrow: string;
  readonly whyHeading: readonly [string, string];
  readonly why: readonly string[];
  readonly shopCta: string;
  readonly imageAlt: string;
  readonly scope: string;
  readonly faqEyebrow: string;
  readonly faqHeading: string;
  readonly faqs: readonly Faq[];
  readonly ctaHeading: string;
  readonly ctaText: string;
  readonly seo: { readonly title: string; readonly description: string };
}

export const TECHNOLOGY_PAGE: LocalizedContent<TechnologyPageContent> = {
  es: {
    eyebrow: 'Tecnología',
    heading: ['Toda la información de tu barco,', 'en las pantallas que ya tienes.'],
    lead:
      'Embarcarte reúne los datos de tus instrumentos y los muestra en tu móvil, tablet u ordenador. Sin internet, sin pantallas de una sola marca y sin tener que cambiarlo todo de golpe.',
    coreCta: 'Conocer Embarcarte Core',
    demoCta: 'Solicitar una demostración',
    heroAlt: 'Proa de un velero sobre agua turquesa',
    benefitsEyebrow: 'Lo que puedes hacer',
    benefitsHeading: 'Más control a bordo, menos complicaciones',
    benefits: [
      { icon: 'keep', title: 'Conserva lo que funciona', text: 'Tus instrumentos actuales siguen siendo útiles. Los integramos en lugar de sustituirlos.' },
      { icon: 'devices', title: 'Usa tus dispositivos', text: 'Consulta viento, profundidad, velocidad, posición y barcos cercanos en el móvil, la tablet o el ordenador.' },
      { icon: 'offline', title: 'Sin internet', text: 'Todo funciona dentro del barco, también lejos de la costa y sin cobertura.' },
      { icon: 'layers', title: 'Renueva por partes', text: 'Añade instrumentos cuando lo necesites, sin cambiar de sistema ni empezar de cero.' },
      { icon: 'shield', title: 'Datos en los que confiar', text: 'Sabes de dónde viene cada dato y recibes un aviso si deja de llegar o no es fiable.' },
      { icon: 'support', title: 'Te acompañamos', text: 'Revisamos tu barco, instalamos, configuramos y te damos soporte cuando lo necesites.' },
    ],
    howEyebrow: 'Cómo funciona',
    howHeading: 'Tres pasos, sin complicaciones',
    howNote: 'Tú navegas; Embarcarte se encarga de que la información llegue clara a tus pantallas.',
    how: [
      'Conectamos tus instrumentos actuales y, si quieres, los nuevos instrumentos Embarcarte.',
      'Embarcarte Core reúne toda la información y comprueba que sea correcta.',
      'Abres el navegador de tu móvil, tablet u ordenador y lo tienes todo a mano.',
    ],
    modulesEyebrow: 'Soluciones',
    modulesHeading: 'Equipos y aplicaciones',
    modulesNote: 'Elige piezas sueltas o un sistema completo, instalado y configurado para tu embarcación.',
    kinds: { Software: 'Aplicación de navegación', Hardware: 'Equipos para tu barco' },
    whyEyebrow: 'Por qué abierto',
    whyHeading: ['Tu barco, tus datos,', 'tus decisiones.'],
    why: [
      'Combina equipos de distintos fabricantes.',
      'Sustituye o amplía piezas sin cambiar todo el sistema.',
      'Tus datos de navegación se quedan en tu barco.',
      'Probamos cada versión antes de que llegue a tu barco.',
      'Solo cartografía de uso legal, respetando las licencias comerciales.',
    ],
    shopCta: 'Ir a la tienda',
    imageAlt: 'Velero navegando en mar abierto',
    scope:
      'Embarcarte Core está en desarrollo. Su primera versión se centra en mostrar e integrar los datos de tus instrumentos; no actúa sobre el piloto automático ni necesita internet. Se comercializará después de validarlo en embarcación.',
    faqEyebrow: 'Preguntas frecuentes',
    faqHeading: 'Lo que suelen preguntarnos',
    faqs: [
      {
        q: '¿Tengo que cambiar mis instrumentos?',
        a: 'No. La idea es aprovechar la electrónica que ya funciona a bordo y añadir instrumentos nuevos solo cuando tú lo decidas.',
      },
      {
        q: '¿Necesito instalar alguna aplicación?',
        a: 'No. Abres el navegador de tu móvil, tablet u ordenador conectado a la red del barco y ves tus datos.',
      },
      {
        q: '¿Funciona sin internet?',
        a: 'Sí. Todo funciona dentro del barco, sin depender de cobertura móvil ni de servicios en la nube.',
      },
      {
        q: '¿Qué pasa si un instrumento deja de funcionar?',
        a: 'Lo verás enseguida: Embarcarte avisa cuando un dato deja de llegar o no es fiable y, si hay otro instrumento que mide lo mismo, puede usarse como alternativa.',
      },
      {
        q: '¿Cuándo estará disponible Embarcarte Core?',
        a: 'Está en desarrollo. Antes de venderlo lo validamos en embarcación. Si quieres, te avisamos cuando haya novedades.',
      },
    ],
    ctaHeading: '¿Quieres ver qué podemos hacer en tu barco?',
    ctaText: 'Cuéntanos qué equipos llevas a bordo y te explicamos cómo aprovecharlos.',
    seo: {
      title: 'Electrónica náutica para tu barco: Embarcarte Core, Navigator y Pilot',
      description:
        'Ve los datos de tus instrumentos en el móvil, la tablet o el ordenador, sin internet y sin cambiar todo tu equipo. Conoce Embarcarte Core, la app Embarcarte Navigator y el piloto automático Embarcarte Pilot.',
    },
  },
  en: {
    eyebrow: 'Technology',
    heading: ['All your boat’s information,', 'on the screens you already own.'],
    lead:
      'Embarcarte gathers data from your instruments and shows it on your phone, tablet or computer. No internet, no single-brand displays and no need to change everything at once.',
    coreCta: 'Discover Embarcarte Core',
    demoCta: 'Request a demonstration',
    heroAlt: 'Bow of a sailing boat over turquoise water',
    benefitsEyebrow: 'What you can do',
    benefitsHeading: 'More control on board, fewer complications',
    benefits: [
      { icon: 'keep', title: 'Keep what works', text: 'Your current instruments stay useful. We integrate them instead of replacing them.' },
      { icon: 'devices', title: 'Use your devices', text: 'Check wind, depth, speed, position and nearby vessels on your phone, tablet or computer.' },
      { icon: 'offline', title: 'No internet', text: 'Everything works inside the boat, even far from shore and without coverage.' },
      { icon: 'layers', title: 'Upgrade step by step', text: 'Add instruments when you need them, without changing systems or starting over.' },
      { icon: 'shield', title: 'Data you can trust', text: 'Know where each reading comes from and get an alert if it stops arriving or cannot be trusted.' },
      { icon: 'support', title: 'We are with you', text: 'We review your boat, install, configure and support you whenever you need it.' },
    ],
    howEyebrow: 'How it works',
    howHeading: 'Three simple steps',
    howNote: 'You sail; Embarcarte makes sure the information reaches your screens clearly.',
    how: [
      'We connect your current instruments and, if you wish, the new Embarcarte instruments.',
      'Embarcarte Core gathers all the information and checks that it is correct.',
      'Open the browser on your phone, tablet or computer and everything is at hand.',
    ],
    modulesEyebrow: 'Solutions',
    modulesHeading: 'Equipment and apps',
    modulesNote: 'Choose individual products or a complete system configured for your vessel.',
    kinds: { Software: 'Navigation app', Hardware: 'Equipment for your boat' },
    whyEyebrow: 'Why open',
    whyHeading: ['Your boat, your data,', 'your decisions.'],
    why: [
      'Combine equipment from different manufacturers.',
      'Replace or expand components without changing the entire system.',
      'Your navigation data remains on your boat.',
      'We test every version before it reaches your boat.',
      'Lawful chart data only, respecting commercial licences.',
    ],
    shopCta: 'Visit the shop',
    imageAlt: 'Sailing boat on the open sea',
    scope:
      'Embarcarte Core is in development. Its first version focuses on showing and integrating data from your instruments; it does not act on the autopilot or need the internet. It will be sold after validation on a boat.',
    faqEyebrow: 'Frequently asked questions',
    faqHeading: 'What people usually ask us',
    faqs: [
      {
        q: 'Do I have to replace my instruments?',
        a: 'No. The idea is to make use of the electronics that already work on board and add new instruments only when you decide.',
      },
      {
        q: 'Do I need to install an app?',
        a: "No. Open the browser on your phone, tablet or computer connected to the boat's network and see your data.",
      },
      {
        q: 'Does it work without internet?',
        a: 'Yes. Everything works inside the boat, without relying on mobile coverage or cloud services.',
      },
      {
        q: 'What happens if an instrument stops working?',
        a: 'You will see it straight away: Embarcarte warns you when a reading stops arriving or cannot be trusted and, if another instrument measures the same thing, it can be used instead.',
      },
      {
        q: 'When will Embarcarte Core be available?',
        a: 'It is in development. Before selling it we validate it on a boat. If you like, we will let you know when there is news.',
      },
    ],
    ctaHeading: 'Want to see what we can do on your boat?',
    ctaText: 'Tell us which equipment you have on board and we will explain how to make the most of it.',
    seo: {
      title: 'Marine electronics for your boat: Embarcarte Core, Navigator and Pilot',
      description:
        'See your instrument data on your phone, tablet or computer, without internet and without replacing all your equipment. Discover Embarcarte Core, the Embarcarte Navigator app and the Embarcarte Pilot autopilot.',
    },
  },
};
