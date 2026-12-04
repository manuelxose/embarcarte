import type { TechnologyContent, TechnologySlug } from '../models/technology';

/**
 * Published Spanish copy. The keys are the stable slugs; the English file must
 * cover exactly the same ones (the type below enforces it).
 * Copy describes what each module does for the owner, never its internal design.
 */
export const TECHNOLOGY_ES: Record<TechnologySlug, TechnologyContent> = {
  'embarcarte-core': {
    name: 'Embarcarte Core',
    tagline: 'Conserva tus instrumentos, usa tu móvil, tablet u ordenador y renueva tu barco por partes.',
    description:
      'Embarcarte Core es la unidad que se instala a bordo para reunir la información de tus instrumentos actuales ' +
      'y mostrarla en los dispositivos que ya tienes, sin depender de internet ni de pantallas de una sola marca. ' +
      'Cuando quieras, podrás añadir instrumentos Embarcarte de viento, velocidad y profundidad sin cambiar de sistema ' +
      'ni perder lo que ya funciona.',
    features: [
      'Aprovecha la electrónica que ya tienes: viento, profundidad, velocidad, GPS y AIS',
      'Ves tus datos en el móvil, la tablet o el ordenador, desde el navegador y sin instalar nada',
      'Funciona sin internet, dentro del propio barco',
      'Sigue recogiendo datos aunque no haya ninguna pantalla encendida',
      'Eliges qué instrumento manda cuando hay dos que miden lo mismo',
      'Te avisa cuando un dato deja de llegar o no es fiable',
      'Crece contigo: añade instrumentos Embarcarte cuando lo necesites',
      'Primera versión centrada en mostrar e integrar datos, sin actuar sobre el piloto automático',
    ],
    specs: [
      { label: 'Estado', value: 'En desarrollo. Se comercializará tras validarlo en embarcación' },
      { label: 'Pantallas', value: 'Tu móvil, tablet u ordenador' },
      { label: 'Internet', value: 'No es necesario' },
      { label: 'Instrumentos', value: 'Los que ya tienes y los de Embarcarte' },
      { label: 'Instalación', value: 'A bordo, con la instalación eléctrica del barco' },
      { label: 'Primera versión', value: 'Mostrar e integrar datos; sin control del piloto' },
    ],
    audience:
      'Armadores que quieren modernizar la electrónica de su barco poco a poco, conservando sus instrumentos y usando los dispositivos que ya tienen.',
    status: 'En desarrollo',
    brand: 'Embarcarte',
  },
  navegador: {
    name: 'Embarcarte Navigator',
    tagline: 'La app de navegación de tu barco: carta, instrumentos, alarmas y rutas en cualquier pantalla.',
    description:
      'Aplicación de navegación que se abre en el navegador y funciona sin internet dentro del barco. ' +
      'Reúne en un solo lugar la carta náutica con tus cartas guardadas a bordo, los barcos de alrededor, los instrumentos, ' +
      'las alarmas de seguridad, la planificación de rutas y el rendimiento a vela. ' +
      'Las alarmas son una ayuda: no sustituyen la guardia a bordo.',
    features: [
      'Carta náutica con tu posición, rumbo, tracks y anillos de distancia',
      'Cartas guardadas a bordo que se abren sin conexión; solo cartas de uso legal',
      'Barcos cercanos por AIS con aviso de riesgo de colisión',
      'Alarma de fondeo con radio ajustable y aviso si el barco garrea',
      'Hombre al agua: guarda posición y hora con un toque e indica distancia y rumbo para volver',
      'Aviso de poca profundidad por delante según la carta',
      'Rutas y waypoints en la carta, con importación de archivos GPX',
      'Panel de instrumentos a tu medida: navegación, viento, profundidad, motor y energía',
      'Rendimiento a vela: polares, velocidad objetivo y VMG',
      'Cada dato indica si está al día, retrasado o falta',
      'Repaso de travesías anteriores',
      'Funciona en iPad, Android, Windows, macOS o Linux, sin instalar nada',
    ],
    specs: [
      { label: 'Estado', value: 'Incluido con Embarcarte Core' },
      { label: 'Dónde se usa', value: 'En el navegador de tu tablet, móvil u ordenador' },
      { label: 'Internet', value: 'No es necesario a bordo' },
      { label: 'Motor y energía', value: 'Cuando el barco dispone de esos datos' },
      { label: 'Meteorología', value: 'Capa de viento, olas y corrientes en desarrollo' },
      { label: 'Ideal para', value: 'Vela y motor, escuelas y chárter' },
    ],
    audience: 'Armadores de vela y motor, escuelas náuticas y empresas de chárter.',
    status: 'Incluido con Embarcarte Core',
  },
  'piloto-automatico': {
    name: 'Embarcarte Pilot',
    tagline: 'Piloto automático abierto y fácil de mantener, con la seguridad por delante.',
    description:
      'Piloto automático para gobernar a rumbo o a viento, pensado para renovar equipos antiguos ' +
      'y mantenerse con piezas accesibles. Incluye parada de emergencia y protecciones automáticas.',
    features: [
      'Modos de rumbo y de viento',
      'Parada de emergencia física',
      'Se desconecta solo si detecta un fallo de comunicación',
      'Protección frente a sobrecargas del motor',
      'Compatible con muchos actuadores habituales',
    ],
    specs: [
      { label: 'Modos', value: 'Rumbo y viento' },
      { label: 'Seguridad', value: 'Parada de emergencia y protecciones automáticas' },
      { label: 'Instalación', value: 'Valorada para cada barco' },
    ],
    audience: 'Armadores que quieren renovar o crear un piloto automático mantenible.',
  },
};
