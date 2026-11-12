import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import type { Position } from './mc33-state';

export interface Mc34DisplayReading {
  label: string;
  value: number | null;
  unit: string;
  source: string;
  observedAt: string | null;
  status: 'current' | 'stale' | 'unavailable';
}

@Component({
  selector: 'mc34-display',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-labelledby="display-heading"
      data-testid="display-panel"
      [class.compact]="compact()"
    >
      <header>
        <div>
          <p class="eyebrow">DEMO · DISPLAY</p>
          <h2 id="display-heading">{{ text().title }}</h2>
          <p>{{ text().disclaimer }}</p>
        </div>
        <p role="status">{{ connected() ? text().connected : text().disconnected }}</p>
      </header>
      <p>
        <strong>{{ vessel() }}</strong> · {{ text().mode }}:
        {{ compact() ? text().compact : text().standard }}
      </p>
      <div class="controls">
        <label for="display-view">{{ text().view }}</label>
        <select id="display-view" [value]="view()" (change)="setView($event)">
          <option value="all">{{ text().all }}</option>
          <option value="navigation">{{ text().navigation }}</option>
          <option value="sensors">{{ text().sensors }}</option>
        </select>
        <button type="button" (click)="setCompact(!compact())">
          {{ compact() ? text().standard : text().compact }}
        </button>
        <button type="button" (click)="connectionChange.emit(!connected())">
          {{ connected() ? text().disconnect : text().restore }}
        </button>
      </div>
      @if (!connected()) {
        <p class="warning" role="status">{{ text().connectionWarning }}</p>
      }
      @if (view() !== 'sensors') {
        <div class="group">
          <h3>{{ text().navigation }}</h3>
          <p>
            {{ text().status }}:
            {{ statusLabel(connected() ? positionStatus().toLowerCase() : 'unavailable') }}
          </p>
          @if (connected() && position() && positionStatus() !== 'UNAVAILABLE') {
            <dl class="readings">
              <div>
                <dt>{{ text().position }}</dt>
                <dd>{{ position()!.lat }}, {{ position()!.lon }}</dd>
              </div>
              <div>
                <dt>{{ text().heading }}</dt>
                <dd>
                  {{ position()!.heading === null ? '—' : position()!.heading!.toFixed(1) + '°' }}
                </dd>
              </div>
              <div>
                <dt>{{ text().speed }}</dt>
                <dd>
                  {{ position()!.speed === null ? '—' : position()!.speed!.toFixed(1) + ' kn' }}
                </dd>
              </div>
            </dl>
            <p>
              {{ text().source }}: {{ position()!.source }} · {{ text().observed }}:
              {{ position()!.timestamp }}
            </p>
          } @else {
            <p>{{ text().unavailable }}</p>
          }
        </div>
      }
      @if (view() !== 'navigation') {
        <div class="group">
          <h3>{{ text().sensors }}</h3>
          @if (readings().length) {
            <dl class="readings">
              @for (reading of readings(); track $index) {
                <div>
                  <dt>{{ reading.label }}</dt>
                  <dd>
                    {{
                      connected() && reading.status !== 'unavailable' && reading.value !== null
                        ? reading.value + ' ' + reading.unit
                        : '—'
                    }}
                  </dd>
                  <dd>{{ statusLabel(connected() ? reading.status : 'unavailable') }}</dd>
                  <dd>{{ text().source }}: {{ reading.source }}</dd>
                  <dd>{{ text().observed }}: {{ reading.observedAt || '—' }}</dd>
                </div>
              }
            </dl>
          } @else {
            <p>{{ text().unavailable }}</p>
          }
        </div>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
      color: var(--ink, #17365d);
    }
    section {
      padding: clamp(1rem, 3vw, 2rem);
      border: 1px solid var(--line, #e1edf5);
      background: var(--paper, #fff);
    }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem;
    }
    h2,
    h3 {
      font-family: var(--display, sans-serif);
      margin: 0.25rem 0;
    }
    .eyebrow {
      color: var(--sea, #1776ad);
      font-weight: 700;
      font-size: 0.8rem;
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.6rem;
    }
    button,
    select {
      min-height: 44px;
      padding: 0.5rem 0.75rem;
      font: inherit;
    }
    button:focus-visible,
    select:focus-visible {
      outline: 3px solid var(--sea, #1776ad);
      outline-offset: 2px;
    }
    .group {
      margin-top: 1.5rem;
      border-top: 1px solid var(--line, #e1edf5);
      padding-top: 1rem;
    }
    .readings {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
      gap: 0.75rem;
    }
    .readings div {
      padding: 1rem;
      background: var(--mist, #f2f9fd);
      overflow-wrap: anywhere;
    }
    dt {
      font-weight: 700;
    }
    dd {
      margin: 0.25rem 0;
    }
    dd:first-of-type {
      font-size: 1.5rem;
    }
    .compact .readings div {
      padding: 0.5rem;
    }
    .warning {
      border-left: 0.25rem solid #996100;
      padding-left: 0.75rem;
    }
  `,
})
export class Mc34Display {
  readonly locale = input<'es' | 'en'>('es');
  readonly vessel = input.required<string>();
  readonly position = input<Position | null>(null);
  readonly positionStatus = input<'CURRENT' | 'STALE' | 'UNAVAILABLE'>('UNAVAILABLE');
  readonly readings = input<readonly Mc34DisplayReading[]>([]);
  readonly connected = input(true);
  readonly connectionChange = output<boolean>();
  readonly view = signal<'all' | 'navigation' | 'sensors'>('all');
  readonly compact = signal(false);
  constructor() {
    afterNextRender(() => {
      try {
        const saved = localStorage.getItem('mc34-display-view');
        if (saved === 'all' || saved === 'navigation' || saved === 'sensors') this.view.set(saved);
        this.compact.set(localStorage.getItem('mc34-display-compact') === 'true');
      } catch {
        /* Storage is optional in restricted browser contexts. */
      }
    });
  }
  readonly text = computed(() =>
    this.locale() === 'es'
      ? {
          title: 'Instrumentos a bordo',
          disclaimer: 'Pantalla simulada. No usar para navegar.',
          connected: 'HUB conectado',
          disconnected: 'HUB desconectado',
          mode: 'Modo de pantalla',
          compact: 'Vista compacta',
          standard: 'Vista estándar',
          view: 'Información',
          all: 'Todo',
          navigation: 'Navegación',
          sensors: 'Sensores',
          disconnect: 'Desconectar HUB',
          restore: 'Restablecer conexión',
          connectionWarning: 'Datos no disponibles mientras DISPLAY está desconectado.',
          status: 'Estado',
          position: 'Posición',
          heading: 'Rumbo',
          speed: 'Velocidad',
          source: 'Fuente',
          observed: 'Observado',
          unavailable: 'No disponible',
          current: 'Actual',
          stale: 'Antiguo',
        }
      : {
          title: 'Onboard instruments',
          disclaimer: 'Simulated display. Not for navigation.',
          connected: 'HUB connected',
          disconnected: 'HUB disconnected',
          mode: 'Display mode',
          compact: 'Compact view',
          standard: 'Standard view',
          view: 'Information',
          all: 'All',
          navigation: 'Navigation',
          sensors: 'Sensors',
          disconnect: 'Disconnect HUB',
          restore: 'Restore connection',
          connectionWarning: 'Data unavailable while DISPLAY is disconnected.',
          status: 'Status',
          position: 'Position',
          heading: 'Heading',
          speed: 'Speed',
          source: 'Source',
          observed: 'Observed',
          unavailable: 'Unavailable',
          current: 'Current',
          stale: 'Stale',
        },
  );
  setView(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'all' || value === 'navigation' || value === 'sensors') {
      this.view.set(value);
      try {
        localStorage.setItem('mc34-display-view', value);
      } catch {
        /* Storage is optional. */
      }
    }
  }
  setCompact(value: boolean): void {
    this.compact.set(value);
    try {
      localStorage.setItem('mc34-display-compact', String(value));
    } catch {
      /* Storage is optional. */
    }
  }
  statusLabel(status: string): string {
    return status === 'current'
      ? this.text().current
      : status === 'stale'
        ? this.text().stale
        : this.text().unavailable;
  }
}
