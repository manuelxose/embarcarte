import type { TechnologyContent, TechnologySlug } from '../models/technology';

/**
 * Published English copy. Every field the Spanish page publishes is translated
 * here — nothing is invented and no capability is claimed beyond the Spanish
 * source. The keys are the stable slugs; the type below enforces parity.
 */
export const TECHNOLOGY_EN: Record<TechnologySlug, TechnologyContent> = {
  'embarcarte-core': {
    name: 'Embarcarte Core',
    tagline: 'Keep your instruments, use your phone, tablet or computer and upgrade your boat step by step.',
    description:
      'Embarcarte Core is the unit installed on board to gather the information from your current instruments ' +
      'and show it on the devices you already own, without relying on the internet or single-brand displays. ' +
      'Whenever you like, you will be able to add Embarcarte wind, speed and depth instruments without changing systems ' +
      'or losing what already works.',
    features: [
      'Makes use of the electronics you already have: wind, depth, speed, GPS and AIS',
      'See your data on your phone, tablet or computer, in the browser with nothing to install',
      'Works without internet, inside the boat itself',
      'Keeps collecting data even when no screen is switched on',
      'Choose which instrument leads when two measure the same thing',
      'Warns you when a reading stops arriving or cannot be trusted',
      'Grows with you: add Embarcarte instruments when you need them',
      'First version focused on showing and integrating data, without acting on the autopilot',
    ],
    specs: [
      { label: 'Status', value: 'In development. It will be sold after validation on a boat' },
      { label: 'Screens', value: 'Your phone, tablet or computer' },
      { label: 'Internet', value: 'Not required' },
      { label: 'Instruments', value: 'The ones you have and Embarcarte ones' },
      { label: 'Installation', value: "On board, powered by the boat's electrical system" },
      { label: 'First version', value: 'Show and integrate data; no autopilot control' },
    ],
    audience:
      'Owners who want to modernise their boat electronics gradually, keeping their instruments and using the devices they already own.',
    status: 'In development',
    brand: 'Embarcarte',
  },
  navegador: {
    name: 'Embarcarte Navigator',
    tagline: "Your boat's navigation app: chart, instruments, alarms and routes on any screen.",
    description:
      'Navigation app that opens in the browser and works without internet inside the boat. ' +
      'It brings together the nautical chart with your charts stored on board, nearby vessels, instruments, ' +
      'safety alarms, route planning and sailing performance. ' +
      'Alarms are a support: they do not replace keeping watch on board.',
    features: [
      'Nautical chart with your position, heading, tracks and range rings',
      'Charts stored on board that open offline; lawful charts only',
      'Nearby vessels via AIS with collision-risk alerts',
      'Anchor watch with adjustable radius and an alert if the boat drags',
      'Man overboard: saves the position and time with one tap, and shows distance and bearing to return',
      'Shallow water ahead alert based on the chart',
      'Routes and waypoints on the chart, with GPX file import',
      'Instrument dashboard your way: navigation, wind, depth, engine and power',
      'Sailing performance: polars, target speed and VMG',
      'Every reading shows whether it is current, delayed or missing',
      'Replay of past passages',
      'Works on iPad, Android, Windows, macOS or Linux, with nothing to install',
    ],
    specs: [
      { label: 'Status', value: 'Included with Embarcarte Core' },
      { label: 'Where it runs', value: 'In the browser of your tablet, phone or computer' },
      { label: 'Internet', value: 'Not required on board' },
      { label: 'Engine and power', value: 'When the boat provides that data' },
      { label: 'Weather', value: 'Wind, wave and current layer in development' },
      { label: 'Ideal for', value: 'Sail and power, schools and charter' },
    ],
    audience: 'Sail and power boat owners, sailing schools and charter companies.',
    status: 'Included with Embarcarte Core',
  },
  'piloto-automatico': {
    name: 'Embarcarte Pilot',
    tagline: 'An open, easy-to-maintain autopilot, with safety first.',
    description:
      'Autopilot that steers to a heading or to the wind, designed to renew older equipment ' +
      'and be maintained with accessible parts. It includes an emergency stop and automatic protections.',
    features: [
      'Heading and wind modes',
      'Physical emergency stop',
      'Disengages on its own if it detects a communication fault',
      'Protection against motor overload',
      'Compatible with many common drive units',
    ],
    specs: [
      { label: 'Modes', value: 'Heading and wind' },
      { label: 'Safety', value: 'Emergency stop and automatic protections' },
      { label: 'Installation', value: 'Assessed for each boat' },
    ],
    audience: 'Owners who want to renew or build a maintainable autopilot.',
  },
};
