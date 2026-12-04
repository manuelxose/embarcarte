import type { RouteId } from '../../../core/i18n/locale-routes';
import type { IMAGES } from '../../../core/images';
import type { LocalizedContent } from '../../../shared/models/localized';
import type { IconName } from '../../../shared/ui/icon';

interface Benefit {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
}

interface Device {
  readonly name: string;
  readonly status: string;
  readonly text: string;
  readonly first?: boolean;
}

interface HomeLine {
  readonly title: string;
  readonly text: string;
  readonly cta: string;
  readonly routeId: RouteId;
  readonly image: keyof typeof IMAGES;
  readonly alt: string;
}

export interface Faq {
  readonly q: string;
  readonly a: string;
}

export interface HomeContent {
  readonly eyebrow: string;
  /** Second entry is emphasised. */
  readonly heading: readonly [string, string];
  readonly intro: string;
  readonly heroAlt: string;
  readonly primaryCta: string;
  readonly secondaryCta: string;
  readonly badges: readonly string[];
  readonly benefitsLabel: string;
  readonly benefits: readonly Benefit[];
  readonly coreEyebrow: string;
  readonly coreHeading: string;
  readonly coreText: string;
  readonly coreChecks: readonly string[];
  readonly coreCta: string;
  readonly coreAlt: string;
  readonly coreNote: { readonly title: string; readonly text: string };
  readonly stagesEyebrow: string;
  readonly stagesHeading: string;
  readonly stagesNote: string;
  readonly stages: readonly { readonly badge: string; readonly title: string; readonly text: string; readonly points: readonly string[] }[];
  readonly devicesEyebrow: string;
  readonly devicesHeading: string;
  readonly devicesNote: string;
  readonly devices: readonly Device[];
  readonly linesEyebrow: string;
  readonly linesHeading: string;
  readonly linesNote: string;
  readonly lines: readonly HomeLine[];
  readonly processEyebrow: string;
  readonly processHeading: string;
  readonly process: readonly string[];
  readonly scope: string;
  readonly faqEyebrow: string;
  readonly faqHeading: string;
  readonly faqs: readonly Faq[];
  readonly guidesEyebrow: string;
  readonly guidesHeading: string;
  readonly ctaHeading: string;
  readonly ctaText: string;
  readonly ctaPrimary: string;
  readonly ctaSecondary: string;
  readonly seo: { readonly title: string; readonly description: string; readonly organization: string };
}

export const HOME_CONTENT: LocalizedContent<HomeContent> = {
  es: {
    eyebrow: 'Electrónica náutica sencilla',
    heading: ['Tu barco conectado,', 'sin cambiar de marca.'],
    intro:
      'Conserva tus instrumentos, usa el móvil, la tablet o el ordenador que ya tienes y moderniza el barco a tu ritmo. Embarcarte reúne toda la información de a bordo en un solo lugar: el Android de la náutica.',
    heroAlt: 'Velero navegando en mar abierto',
    primaryCta: 'Descubre Embarcarte Core',
    secondaryCta: 'Solicitar un estudio',
    badges: ['Sin internet', 'Con tus instrumentos', 'En tus dispositivos'],
    benefitsLabel: 'Ventajas de Embarcarte',
    benefits: [
      { icon: 'keep', title: 'Conserva lo que funciona', text: 'Aprovechamos la electrónica que ya llevas a bordo en lugar de obligarte a sustituirla.' },
      { icon: 'devices', title: 'Tus pantallas de siempre', text: 'Consulta tus datos de navegación en el móvil, la tablet o el ordenador.' },
      { icon: 'offline', title: 'Sin depender de internet', text: 'Todo funciona a bordo, también lejos de la costa y sin cobertura.' },
      { icon: 'layers', title: 'Mejora por partes', text: 'Añade instrumentos cuando quieras sin cambiar de sistema ni empezar de cero.' },
    ],
    coreEyebrow: 'Embarcarte Core',
    coreHeading: 'Toda la información de tu barco, en un solo lugar',
    coreText:
      'Embarcarte Core se instala a bordo y reúne los datos de tus instrumentos para que los veas, claros y fiables, en cualquiera de tus dispositivos. Sin pantallas propietarias, sin suscripciones obligatorias y sin depender de una única marca.',
    coreChecks: [
      'Funciona aunque no haya ninguna pantalla encendida',
      'Te avisa cuando un instrumento deja de enviar datos',
      'Eliges qué instrumento usar para cada dato',
      'Recuerda tu configuración siempre',
    ],
    coreCta: 'Conocer Embarcarte Core',
    coreAlt: 'Proa de una embarcación sobre agua turquesa',
    coreNote: { title: 'En desarrollo', text: 'Se comercializará tras pruebas reales en embarcación.' },
    stagesEyebrow: 'Un sistema que crece contigo',
    stagesHeading: 'Empieza con lo que tienes. Amplía cuando quieras.',
    stagesNote: 'Las dos formas de trabajar conviven: no tienes que elegir ni renunciar a nada.',
    stages: [
      {
        badge: 'Hoy',
        title: 'Integra los instrumentos que ya tienes',
        text: 'Conectamos la electrónica que ya funciona en tu barco y la llevamos a tus dispositivos.',
        points: ['Sin cambiar tus equipos', 'Instalación y configuración incluidas', 'Sin conocimientos técnicos'],
      },
      {
        badge: 'Mañana',
        title: 'Añade instrumentos Embarcarte',
        text: 'Cuando quieras renovar, suma nuestros instrumentos sin cambiar de sistema ni perder tu configuración.',
        points: ['Instalación sencilla', 'Se reconocen automáticamente', 'Conviven con tus equipos actuales'],
      },
    ],
    devicesEyebrow: 'Instrumentos Embarcarte',
    devicesHeading: 'Nuestros propios instrumentos, empezando por el viento',
    devicesNote: 'Diseñados para integrarse con Embarcarte Core desde el primer momento.',
    devices: [
      { name: 'Wind', status: 'En desarrollo', text: 'Velocidad y dirección del viento aparente, con calibración sencilla.', first: true },
      { name: 'Speed', status: 'Próximamente', text: 'Velocidad del barco respecto al agua, siempre bien calibrada.' },
      { name: 'Depth', status: 'Próximamente', text: 'Profundidad fiable, con aviso cuando la lectura no es válida.' },
    ],
    linesEyebrow: 'Qué hacemos',
    linesHeading: 'Tecnología, experiencias y traslados',
    linesNote: 'Mientras desarrollamos el Core ofrecemos integraciones a medida, también con equipos de otras marcas.',
    lines: [
      {
        title: 'Tecnología e integración',
        text: 'Estudio, instalación y modernización de la electrónica de tu barco con sistemas abiertos.',
        cta: 'Ver tecnología',
        routeId: 'technology',
        image: 'tech',
        alt: 'Proa de una embarcación sobre agua turquesa',
      },
      {
        title: 'Experiencias náuticas',
        text: 'Salidas por mar para descubrir la costa, aprender y disfrutar desde otra perspectiva.',
        cta: 'Ver experiencias',
        routeId: 'experiences',
        image: 'experiences',
        alt: 'Embarcaciones fondeadas en una bahía',
      },
      {
        title: 'Traslados de embarcaciones',
        text: 'Llevamos tu barco de un puerto a otro con planificación cuidada y seguimiento.',
        cta: 'Solicitar presupuesto',
        routeId: 'delivery',
        image: 'transfers',
        alt: 'Yate a motor navegando',
      },
    ],
    processEyebrow: 'Cómo trabajamos',
    processHeading: 'De tu idea al barco navegando',
    process: [
      'Nos cuentas qué llevas a bordo y qué te gustaría mejorar.',
      'Te proponemos una solución por fases, con presupuesto claro.',
      'Instalamos y configuramos todo en tu embarcación.',
      'Te acompañamos con soporte y actualizaciones.',
    ],
    scope:
      'La primera versión de Embarcarte Core se centra en reunir y mostrar la información de a bordo. No controla el piloto automático ni otros equipos del barco.',
    faqEyebrow: 'Preguntas frecuentes',
    faqHeading: 'Lo que suelen preguntarnos los armadores',
    faqs: [
      {
        q: '¿Tengo que cambiar mis instrumentos actuales?',
        a: 'No. Embarcarte está pensado para aprovechar la electrónica que ya tienes a bordo y mostrarla en tus dispositivos. Revisamos tu instalación para confirmar qué equipos podemos integrar y, si quieres, renuevas instrumentos más adelante.',
      },
      {
        q: '¿Necesito internet en el barco?',
        a: 'No. Embarcarte Core crea su propia red a bordo y todo funciona sin conexión a internet, también lejos de la costa.',
      },
      {
        q: '¿Puedo ver los datos en mi móvil, tablet u ordenador?',
        a: 'Sí. Cualquier dispositivo conectado a la red del barco puede abrir Embarcarte desde el navegador, sin instalar aplicaciones ni comprar pantallas específicas.',
      },
      {
        q: '¿El Core controla el piloto automático?',
        a: 'No en esta primera versión. Embarcarte Core se centra en reunir y mostrar la información de a bordo; no envía órdenes a otros equipos del barco.',
      },
      {
        q: '¿Cuándo estará disponible Embarcarte Core?',
        a: 'Está en desarrollo y se comercializará después de pruebas reales en embarcación. Mientras tanto, ofrecemos estudios e integraciones a medida para modernizar tu barco.',
      },
    ],
    guidesEyebrow: 'Conocimiento a bordo',
    guidesHeading: 'Guías para navegar mejor',
    ctaHeading: '¿Hablamos de tu barco?',
    ctaText: 'Cuéntanos qué llevas a bordo y te proponemos cómo modernizarlo paso a paso, aprovechando lo que ya tienes.',
    ctaPrimary: 'Solicitar estudio',
    ctaSecondary: 'Ver tecnología',
    seo: {
      title: 'Embarcarte · Electrónica náutica para modernizar tu barco',
      description:
        'Moderniza la electrónica de tu barco sin cambiar de marca: conserva tus instrumentos y consulta todos tus datos en el móvil, la tablet o el ordenador.',
      organization:
        'Embarcarte ofrece electrónica náutica abierta: integración de instrumentos, Embarcarte Core, experiencias en el mar y traslados de embarcaciones.',
    },
  },
  en: {
    eyebrow: 'Marine electronics made simple',
    heading: ['Your boat connected,', 'without switching brands.'],
    intro:
      'Keep your instruments, use the phone, tablet or computer you already own and upgrade your boat at your own pace. Embarcarte brings all your onboard information together in one place: the Android of marine electronics.',
    heroAlt: 'Sailboat sailing on the open sea',
    primaryCta: 'Discover Embarcarte Core',
    secondaryCta: 'Request a study',
    badges: ['No internet needed', 'With your instruments', 'On your devices'],
    benefitsLabel: 'Embarcarte benefits',
    benefits: [
      { icon: 'keep', title: 'Keep what works', text: 'We make use of the electronics already on board instead of making you replace them.' },
      { icon: 'devices', title: 'Your usual screens', text: 'See your navigation data on your phone, tablet or computer.' },
      { icon: 'offline', title: 'No internet needed', text: 'Everything works on board, even far from the coast and without coverage.' },
      { icon: 'layers', title: 'Upgrade step by step', text: 'Add instruments whenever you like without changing systems or starting over.' },
    ],
    coreEyebrow: 'Embarcarte Core',
    coreHeading: 'All your boat’s information, in one place',
    coreText:
      'Embarcarte Core is installed on board and brings your instruments’ data together so you can see it, clear and reliable, on any of your devices. No proprietary displays, no mandatory subscriptions and no dependence on a single brand.',
    coreChecks: [
      'Works even with no screen switched on',
      'Tells you when an instrument stops sending data',
      'You choose which instrument to use for each value',
      'Always remembers your settings',
    ],
    coreCta: 'Discover Embarcarte Core',
    coreAlt: 'Bow of a boat over turquoise water',
    coreNote: { title: 'In development', text: 'It will go on sale after real sea trials.' },
    stagesEyebrow: 'A system that grows with you',
    stagesHeading: 'Start with what you have. Expand whenever you like.',
    stagesNote: 'Both ways of working live side by side: you never have to choose or give anything up.',
    stages: [
      {
        badge: 'Today',
        title: 'Integrate the instruments you already have',
        text: 'We connect the electronics already working on your boat and bring them to your devices.',
        points: ['No need to replace equipment', 'Installation and setup included', 'No technical knowledge needed'],
      },
      {
        badge: 'Tomorrow',
        title: 'Add Embarcarte instruments',
        text: 'When you want to upgrade, add our instruments without changing systems or losing your settings.',
        points: ['Simple installation', 'Recognised automatically', 'Work alongside your current equipment'],
      },
    ],
    devicesEyebrow: 'Embarcarte instruments',
    devicesHeading: 'Our own instruments, starting with wind',
    devicesNote: 'Designed to work with Embarcarte Core from day one.',
    devices: [
      { name: 'Wind', status: 'In development', text: 'Apparent wind speed and direction, with easy calibration.', first: true },
      { name: 'Speed', status: 'Coming soon', text: 'Boat speed through the water, always well calibrated.' },
      { name: 'Depth', status: 'Coming soon', text: 'Reliable depth, with a warning when the reading is not valid.' },
    ],
    linesEyebrow: 'What we do',
    linesHeading: 'Technology, experiences and boat delivery',
    linesNote: 'While we develop the Core we offer tailored integrations, including equipment from other brands.',
    lines: [
      {
        title: 'Technology and integration',
        text: 'Assessment, installation and upgrade of your boat’s electronics using open systems.',
        cta: 'Explore technology',
        routeId: 'technology',
        image: 'tech',
        alt: 'Bow of a boat over turquoise water',
      },
      {
        title: 'Marine experiences',
        text: 'Trips at sea to explore the coast, learn and enjoy it from another perspective.',
        cta: 'Explore experiences',
        routeId: 'experiences',
        image: 'experiences',
        alt: 'Boats anchored in a bay',
      },
      {
        title: 'Boat delivery',
        text: 'We take your boat from one port to another with careful planning and tracking.',
        cta: 'Request a quote',
        routeId: 'delivery',
        image: 'transfers',
        alt: 'Motor yacht under way',
      },
    ],
    processEyebrow: 'How we work',
    processHeading: 'From your idea to your boat under way',
    process: [
      'Tell us what you have on board and what you would like to improve.',
      'We propose a phased solution with a clear quote.',
      'We install and set everything up on your boat.',
      'We stay with you with support and updates.',
    ],
    scope:
      'The first version of Embarcarte Core focuses on gathering and displaying onboard information. It does not control the autopilot or other equipment on the boat.',
    faqEyebrow: 'FAQ',
    faqHeading: 'What boat owners usually ask us',
    faqs: [
      {
        q: 'Do I have to replace my current instruments?',
        a: 'No. Embarcarte is designed to make use of the electronics you already have on board and show it on your devices. We review your installation to confirm which equipment we can integrate, and you can renew instruments later if you wish.',
      },
      {
        q: 'Do I need internet on the boat?',
        a: 'No. Embarcarte Core creates its own network on board and everything works without an internet connection, even far from the coast.',
      },
      {
        q: 'Can I see the data on my phone, tablet or computer?',
        a: 'Yes. Any device connected to the boat’s network can open Embarcarte in the browser, with no apps to install and no dedicated displays to buy.',
      },
      {
        q: 'Does the Core control the autopilot?',
        a: 'Not in this first version. Embarcarte Core focuses on gathering and displaying onboard information; it sends no commands to other equipment on the boat.',
      },
      {
        q: 'When will Embarcarte Core be available?',
        a: 'It is in development and will go on sale after real sea trials. In the meantime we offer tailored studies and integrations to upgrade your boat.',
      },
    ],
    guidesEyebrow: 'Knowledge on board',
    guidesHeading: 'Guides for better navigation',
    ctaHeading: 'Shall we talk about your boat?',
    ctaText: 'Tell us what you have on board and we will propose how to upgrade it step by step, making the most of what you already own.',
    ctaPrimary: 'Request a study',
    ctaSecondary: 'Explore technology',
    seo: {
      title: 'Embarcarte · Marine electronics to upgrade your boat',
      description:
        'Upgrade your boat’s electronics without switching brands: keep your instruments and see all your data on your phone, tablet or computer.',
      organization:
        'Embarcarte offers open marine electronics: instrument integration, Embarcarte Core, experiences at sea and boat delivery.',
    },
  },
};
