import { afterNextRender, ChangeDetectorRef, Component, HostListener, inject } from '@angular/core';
import { Mc33Nav } from './mc33-nav';
import { Mc33Ais } from './mc33-ais';
import { Mc33Weather } from './mc33-weather';
import { Mc33State, Scenario } from './mc33-state';

@Component({
  selector: 'mc33-demo',
  imports: [Mc33Nav, Mc33Ais, Mc33Weather],
  template: `
    <main class="demo" [attr.lang]="locale">
      <header class="masthead">
        <div>
          <p class="eyebrow">MAREA · INTERNAL DEMO</p>
          <h1>{{ locale === 'es' ? 'Instrumentos simulados' : 'Simulated instruments' }}</h1>
          <p>
            {{
              locale === 'es'
                ? 'Datos sintéticos. No usar para navegación.'
                : 'Synthetic data. Not for navigation.'
            }}
          </p>
        </div>
        <button type="button" (click)="locale = locale === 'es' ? 'en' : 'es'">
          {{ locale === 'es' ? 'English' : 'Español' }}
        </button>
      </header>
      <div class="vessel">
        <strong>{{ state.vessel }}</strong
        ><span>DEMO · {{ state.clock }}</span
        ><span>{{
          state.offline
            ? locale === 'es'
              ? 'Sin conexión · caché'
              : 'Offline · cached'
            : locale === 'es'
              ? 'Simulación local'
              : 'Local simulation'
        }}</span>
      </div>
      <p class="notice">
        {{
          locale === 'es'
            ? state.motionVerified
              ? 'Rumbo y velocidad admitidos con sesión sintética MC-32; posición, AIS y previsión son datos de demostración.'
              : 'Vista experimental: rumbo y velocidad MC-32 no disponibles; posición, AIS y previsión son datos de demostración.'
            : state.motionVerified
              ? 'Heading and speed admitted through an MC-32 synthetic session; position, AIS and forecast are demonstration data.'
              : 'Experimental view: MC-32 heading and speed unavailable; position, AIS and forecast are demonstration data.'
        }}
      </p>
      <nav [attr.aria-label]="locale === 'es' ? 'Instrumentos' : 'Instruments'">
        @for (item of modules; track item) {
          <button
            type="button"
            [attr.data-module]="item"
            [attr.aria-pressed]="module === item"
            (click)="module = item"
          >
            {{ item.toUpperCase() }}
          </button>
        }
      </nav>
      <div class="controls">
        <label for="scenario">{{
          locale === 'es' ? 'Escenario de simulación' : 'Simulation scenario'
        }}</label>
        <select
          id="scenario"
          data-scenario
          [value]="state.scenario"
          (change)="changeScenario($event)"
        >
          @for (item of scenarios; track item) {
            <option [value]="item">{{ item.replaceAll('_', ' ') }}</option>
          }
        </select>
        @if (state.lastRejection) {
          <span role="status"
            >{{ locale === 'es' ? 'Entrada rechazada' : 'Input rejected' }}:
            {{ state.lastRejection }}</span
          >
        }
      </div>
      @switch (module) {
        @case ('nav') {
          <mc33-nav
            [locale]="locale"
            [vesselId]="state.vessel"
            [position]="state.position"
            [status]="state.positionStatus"
            [targets]="navTargets"
            [offline]="state.offline"
          />
        }
        @case ('ais') {
          <mc33-ais
            [locale]="locale"
            [targets]="state.targets"
            [selectedId]="state.selectedId"
            (selectTarget)="state.selectedId = $event"
          />
        }
        @case ('weather') {
          <mc33-weather
            [locale]="locale"
            [forecast]="state.forecast"
            [status]="state.weatherStatus"
            [cached]="state.cached"
          />
        }
      }
    </main>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
        background: #f2f9fd;
        color: #17365d;
        font-family: 'DM Sans', sans-serif;
      }
      .demo {
        max-width: 1160px;
        margin: auto;
        padding: clamp(1rem, 4vw, 2.5rem);
      }
      .masthead {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 1rem;
        align-items: start;
      }
      h1 {
        font-family: Manrope, sans-serif;
        font-size: clamp(1.8rem, 4vw, 3rem);
        margin: 0.25rem 0;
      }
      .eyebrow {
        font-weight: 700;
        font-size: 0.8rem;
      }
      .vessel {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1.5rem;
        background: #17365d;
        color: white;
        padding: 1rem;
      }
      .notice {
        border-left: 4px solid #ad6810;
        background: #fff8e8;
        padding: 0.8rem;
      }
      nav {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin: 1.5rem 0;
        border-bottom: 1px solid #b7cbd7;
      }
      button,
      select {
        font: inherit;
        min-height: 44px;
        padding: 0.5rem 0.85rem;
        border: 1px solid #47718b;
        border-radius: 3px;
        background: white;
        color: #17365d;
      }
      button {
        cursor: pointer;
      }
      button[aria-pressed='true'] {
        color: white;
        background: #17365d;
      }
      button:focus-visible,
      select:focus-visible {
        outline: 3px solid #1776ad;
        outline-offset: 2px;
      }
      .controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
        margin-bottom: 1.5rem;
      }
      select {
        max-width: 100%;
      }
    `,
  ],
})
export class Mc33Demo {
  locale: 'es' | 'en' = 'es';
  module: 'nav' | 'ais' | 'weather' = 'nav';
  readonly modules = ['nav', 'ais', 'weather'] as const;
  readonly scenarios: Scenario[] = [
    'NORMAL_OPERATION',
    'GNSS_LOSS',
    'GNSS_RECOVERY',
    'AIS_STALE',
    'AIS_TARGET_LOST',
    'WEATHER_EXPIRED',
    'WEATHER_UNAVAILABLE',
    'OFFLINE_MODE',
    'NETWORK_RECOVERY',
    'INVALID_OBSERVATION',
    'UNAUTHORIZED_SOURCE',
    'INCOMPATIBLE_CONTRACT',
  ];
  readonly state = new Mc33State();
  private readonly changeDetector = inject(ChangeDetectorRef);
  constructor() {
    afterNextRender(() => this.refreshMotion());
  }
  private refreshMotion() {
    this.state.clearMotion();
    fetch('/__preview/mc33-motion')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (data && !this.state.offline) this.state.acceptMotion(data);
        this.changeDetector.markForCheck();
      })
      .catch(() => {
        this.changeDetector.markForCheck();
      });
  }
  get navTargets() {
    return this.state.targets
      .filter((target) => target.status !== 'lost')
      .map((target) => ({
        id: target.id,
        lat: target.latitude,
        lon: target.longitude,
        status: target.status,
      }));
  }
  changeScenario(event: Event) {
    const scenario = (event.target as HTMLSelectElement).value as Scenario;
    this.state.setScenario(scenario);
    if (scenario === 'NETWORK_RECOVERY') this.refreshMotion();
  }
  @HostListener('window:offline') onOffline() {
    this.state.setScenario('OFFLINE_MODE');
  }
  @HostListener('window:online') onOnline() {
    this.state.setScenario('NETWORK_RECOVERY');
    this.refreshMotion();
  }
}
