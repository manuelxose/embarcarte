import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MareaStatusBadge } from '../../src/app/marea-design-system/components/foundation/marea-status-badge';

export interface Mc33Forecast {
  area: string;
  source: string;
  issuedAt: string;
  periods: readonly { validAt: string; windSpeed: number; windDirection: number; unit: 'kn' }[];
}

@Component({
  selector: 'mc33-weather',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MareaStatusBadge],
  template: `
    <section aria-labelledby="weather-heading" data-testid="weather-panel">
      <header>
        <div>
          <p class="eyebrow">DEMO · WEATHER</p>
          <h2 id="weather-heading">{{ text().heading }}</h2>
          <p>{{ text().disclaimer }}</p>
        </div>
        <span marea-status-badge [tone]="statusTone()" [label]="statusLabel()"></span>
      </header>

      @if (forecast(); as forecast) {
        @if (status() !== 'unavailable' && selected(); as period) {
          <div class="forecast">
            <div class="wind" aria-live="polite">
              <span>{{ text().wind }}</span>
              <strong
                >{{ period.windSpeed }} <small>{{ period.unit }}</small></strong
              >
              <span>{{ text().direction }} {{ period.windDirection }}°</span>
            </div>
            <dl>
              <div>
                <dt>{{ text().area }}</dt>
                <dd>{{ forecast.area }}</dd>
              </div>
              <div>
                <dt>{{ text().source }}</dt>
                <dd>{{ forecast.source }}</dd>
              </div>
              <div>
                <dt>{{ text().issued }}</dt>
                <dd>
                  <time>{{ forecast.issuedAt }}</time>
                </dd>
              </div>
              <div>
                <dt>{{ text().valid }}</dt>
                <dd>
                  <time>{{ period.validAt }}</time>
                </dd>
              </div>
            </dl>
          </div>
          <div class="timeline" role="group" [attr.aria-label]="text().timeline">
            <button type="button" (click)="move(-1)" [disabled]="index() === 0">
              {{ text().previous }}
            </button>
            <span aria-live="polite">{{ index() + 1 }} / {{ forecast.periods.length }}</span>
            <button
              type="button"
              (click)="move(1)"
              [disabled]="index() >= forecast.periods.length - 1"
            >
              {{ text().next }}
            </button>
          </div>
        } @else {
          <p class="empty" role="status">{{ text().unavailable }}</p>
        }
      } @else {
        <p class="empty" role="status">{{ text().unavailable }}</p>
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
      align-items: start;
    }
    header p {
      margin: 0.25rem 0 0.8rem;
    }
    header > div,
    header > span {
      min-width: 0;
      max-width: 100%;
    }
    .eyebrow {
      color: var(--sea, #1776ad);
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.08em;
    }
    h2 {
      margin: 0;
      font-family: var(--display, sans-serif);
    }
    .forecast {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
      gap: 1.5rem;
      margin-top: 1.5rem;
    }
    .wind {
      display: grid;
      align-content: start;
      gap: 0.25rem;
      padding: 1.25rem;
      background: var(--mist, #f2f9fd);
    }
    .wind strong {
      font-size: clamp(2.4rem, 6vw, 4rem);
      line-height: 1.1;
    }
    .wind small {
      font-size: 1rem;
    }
    dl {
      margin: 0;
    }
    dl div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.25rem 1rem;
      padding: 0.55rem 0;
      border-bottom: 1px solid var(--line, #e1edf5);
    }
    dt {
      font-weight: 700;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .timeline {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      margin-top: 1.5rem;
    }
    button {
      min-height: 44px;
      padding: 0.5rem 1rem;
      border: 1px solid currentColor;
      background: transparent;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.55;
      cursor: default;
    }
    button:focus-visible {
      outline: 3px solid var(--sea, #1776ad);
      outline-offset: 3px;
    }
    .empty {
      padding: 1.5rem 0;
    }
  `,
})
export class Mc33Weather {
  readonly locale = input.required<'es' | 'en'>();
  readonly forecast = input.required<Mc33Forecast | null>();
  readonly status = input.required<'current' | 'stale' | 'unavailable'>();
  readonly cached = input(false);
  readonly periodChange = output<number>();
  private readonly selectedIndex = signal(0);
  readonly index = computed(() =>
    Math.min(this.selectedIndex(), Math.max(0, (this.forecast()?.periods.length ?? 1) - 1)),
  );
  readonly selected = computed(() => this.forecast()?.periods[this.index()] ?? null);
  readonly statusTone = computed(() =>
    this.status() === 'current' ? 'safe' : this.status() === 'stale' ? 'stale' : 'warning',
  );
  readonly statusLabel = computed(() => {
    const copy = this.text();
    return this.status() === 'unavailable'
      ? copy.unavailableStatus
      : this.status() === 'stale'
        ? this.cached()
          ? copy.staleCached
          : copy.stale
        : this.cached()
          ? copy.cached
          : copy.current;
  });
  readonly text = computed(() =>
    this.locale() === 'es'
      ? {
          heading: 'Previsión simulada',
          disclaimer: 'Datos sintéticos de demostración; no representan condiciones reales.',
          wind: 'Viento',
          direction: 'Dirección',
          area: 'Área',
          source: 'Fuente',
          issued: 'Emisión',
          valid: 'Válida para',
          timeline: 'Periodos de previsión',
          previous: 'Periodo anterior',
          next: 'Periodo siguiente',
          unavailable: 'No hay una previsión disponible para esta área.',
          unavailableStatus: 'No disponible',
          stale: 'Caducada',
          staleCached: 'Caducada · en memoria',
          cached: 'En memoria',
          current: 'Simulación actual',
        }
      : {
          heading: 'Simulated forecast',
          disclaimer: 'Synthetic demonstration data; it does not represent actual conditions.',
          wind: 'Wind',
          direction: 'Direction',
          area: 'Area',
          source: 'Source',
          issued: 'Issued',
          valid: 'Valid at',
          timeline: 'Forecast periods',
          previous: 'Previous period',
          next: 'Next period',
          unavailable: 'No forecast is available for this area.',
          unavailableStatus: 'Unavailable',
          stale: 'Expired',
          staleCached: 'Expired · in memory',
          cached: 'In memory',
          current: 'Current simulation',
        },
  );

  move(delta: number): void {
    const next = Math.max(
      0,
      Math.min(this.index() + delta, (this.forecast()?.periods.length ?? 1) - 1),
    );
    this.selectedIndex.set(next);
    this.periodChange.emit(next);
  }
}
