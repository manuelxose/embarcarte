import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/** Display projection only: admission and provenance are enforced by the shared consumer. */
export interface Mc33AisTarget {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  course: number | null;
  speed: number | null;
  observedAt: string;
  source: string;
  status: 'current' | 'stale' | 'lost';
}

const COPY = {
  es: {
    title: 'Tráfico AIS simulado',
    description: 'Solo recepción · datos sintéticos, no usar para navegar.',
    list: 'Seleccionar un objetivo',
    empty: 'No hay objetivos disponibles.',
    prompt: 'Selecciona un objetivo para ver su información.',
    status: 'Estado',
    current: 'Actual',
    stale: 'Dato antiguo',
    lost: 'Objetivo perdido',
    position: 'Posición',
    course: 'Rumbo',
    speed: 'Velocidad',
    time: 'Observado',
    source: 'Fuente',
    unavailable: 'No disponible',
    identity: 'Identidad',
  },
  en: {
    title: 'Simulated AIS traffic',
    description: 'Receive only · synthetic data, not for navigation.',
    list: 'Select a target',
    empty: 'No targets available.',
    prompt: 'Select a target to inspect its information.',
    status: 'Status',
    current: 'Current',
    stale: 'Stale data',
    lost: 'Target lost',
    position: 'Position',
    course: 'Course',
    speed: 'Speed',
    time: 'Observed',
    source: 'Source',
    unavailable: 'Unavailable',
    identity: 'Identity',
  },
} as const;

@Component({
  selector: 'mc33-ais',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="mc33-ais-heading" data-mc33-ais>
      <header>
        <h2 id="mc33-ais-heading">{{ text.title }}</h2>
        <p>{{ text.description }}</p>
      </header>
      <div class="traffic">
        <div>
          <h3>{{ text.list }}</h3>
          @if (targets.length === 0) {
            <p>{{ text.empty }}</p>
          } @else {
            <ul class="targets">
              @for (target of targets; track target.id) {
                <li>
                  <button
                    type="button"
                    [attr.aria-pressed]="selectedId === target.id"
                    (click)="selectTarget.emit(target.id)"
                    [attr.data-target-id]="target.id"
                  >
                    <span>{{ target.name }}</span>
                    <span class="status">{{ text[target.status] }}</span>
                  </button>
                </li>
              }
            </ul>
          }
        </div>
        <div class="detail" aria-live="polite">
          @if (selected; as target) {
            <h3>{{ target.name }}</h3>
            <dl>
              <div>
                <dt>{{ text.identity }}</dt>
                <dd>{{ target.id }}</dd>
              </div>
              <div>
                <dt>{{ text.status }}</dt>
                <dd>{{ text[target.status] }}</dd>
              </div>
              <div>
                <dt>{{ text.position }}</dt>
                <dd>{{ target.latitude.toFixed(4) }}°, {{ target.longitude.toFixed(4) }}°</dd>
              </div>
              <div>
                <dt>{{ text.course }}</dt>
                <dd>{{ target.course === null ? text.unavailable : target.course + '°' }}</dd>
              </div>
              <div>
                <dt>{{ text.speed }}</dt>
                <dd>{{ target.speed === null ? text.unavailable : target.speed + ' kn' }}</dd>
              </div>
              <div>
                <dt>{{ text.time }}</dt>
                <dd>
                  <time>{{ target.observedAt }}</time>
                </dd>
              </div>
              <div>
                <dt>{{ text.source }}</dt>
                <dd>{{ target.source }}</dd>
              </div>
            </dl>
          } @else {
            <p>{{ text.prompt }}</p>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      color: var(--marea-text-primary, #17365d);
    }
    h2,
    h3 {
      margin: 0 0 0.5rem;
    }
    p {
      margin: 0 0 1rem;
    }
    .traffic {
      display: grid;
      gap: 1.25rem;
    }
    .targets {
      list-style: none;
      padding: 0;
      margin: 0;
      display: grid;
      gap: 0.5rem;
    }
    button {
      width: 100%;
      min-height: 44px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      text-align: left;
      padding: 0.65rem 0.75rem;
      cursor: pointer;
      border: 1px solid var(--marea-border-strong, #57708a);
      background: var(--marea-surface-raised, #fff);
      color: inherit;
      font: inherit;
    }
    button[aria-pressed='true'] {
      border-width: 2px;
      font-weight: 700;
    }
    button:focus-visible {
      outline: 3px solid var(--marea-focus-ring, #1776ad);
      outline-offset: 2px;
    }
    .status {
      font-size: 0.875rem;
    }
    .detail {
      border-block-start: 1px solid var(--marea-border-strong, #57708a);
      padding-block-start: 1rem;
    }
    dl {
      margin: 0;
      display: grid;
      gap: 0.5rem;
    }
    dl div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.25rem 1rem;
    }
    dt {
      font-weight: 700;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    @media (min-width: 48rem) {
      .traffic {
        grid-template-columns: 1fr 1fr;
      }
      .detail {
        border-block-start: 0;
        border-inline-start: 1px solid var(--marea-border-strong, #57708a);
        padding: 0 0 0 1rem;
      }
    }
  `,
})
export class Mc33Ais {
  @Input() locale: 'es' | 'en' = 'es';
  @Input() targets: readonly Mc33AisTarget[] = [];
  @Input() selectedId: string | null = null;
  @Output() readonly selectTarget = new EventEmitter<string>();

  get text() {
    return COPY[this.locale];
  }
  get selected(): Mc33AisTarget | undefined {
    return this.targets.find((target) => target.id === this.selectedId);
  }
}
