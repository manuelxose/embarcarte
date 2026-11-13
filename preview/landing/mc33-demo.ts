import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  HostListener,
  inject,
} from '@angular/core';
import { Mc33Nav } from './mc33-nav';
import { Mc33Ais } from './mc33-ais';
import { Mc33Weather } from './mc33-weather';
import { Mc33State, Scenario } from './mc33-state';
import { registerMc33Offline } from './mc33-offline';
import { MareaTheme } from '../../src/app/marea-design-system/theme/marea-theme';
import { Mc34Demo } from './mc34-demo';
import { Mc35PilotComponent } from './mc35-pilot';
import { Mc35Workspace } from './mc35-workspace';

@Component({
  selector: 'mc33-demo',
  imports: [Mc33Nav, Mc33Ais, Mc33Weather, Mc34Demo, Mc35PilotComponent, Mc35Workspace, MareaTheme],
  template: `
    <marea-theme [mode]="'web-light'" [locale]="locale"
      ><main
        class="demo"
        [attr.lang]="locale"
        [attr.data-offline-ready]="offlineReady"
        [attr.data-session-ready]="state.sessionReady"
      >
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
          <strong>{{ state.vessel }}</strong>
          @if (demoContext; as context) {
            <span
              >{{ locale === 'es' ? 'Organización simulada' : 'Simulated organization' }}:
              {{ context.orgId }}</span
            >
            <span
              >{{ locale === 'es' ? 'Perfil ficticio' : 'Fictional profile' }}:
              {{ actorLabels[context.actor][locale] }}</span
            >
          }
          <span
            >{{ locale === 'es' ? 'Sesión demo' : 'Demo session' }}: {{ state.sessionLabel }}</span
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
              (click)="module = item; pilotContext = pilotContext || item === 'pilot'"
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
              <option [value]="item">
                {{ locale === 'es' ? scenarioLabels[item] : item.replaceAll('_', ' ') }}
              </option>
            }
          </select>
          @if (state.lastRejection) {
            <span role="status"
              >{{ locale === 'es' ? 'Entrada rechazada' : 'Input rejected' }}:
              {{ state.lastRejection }}</span
            >
          }
        </div>
        @if (navigationSync) {
          <p role="status">{{ navigationSync }}</p>
        }
        @if (!demoAuthenticated && module !== 'fleet' && module !== 'professional') {
          <p role="status">
            {{
              locale === 'es'
                ? 'Para usar las operaciones protegidas, inicia sesión en FLEET.'
                : 'To use protected operations, sign in to FLEET.'
            }}
            <button type="button" (click)="module = 'fleet'">FLEET</button>
          </p>
        }
        <div [hidden]="module !== 'fleet' && module !== 'professional'">
          <mc35-workspace
            [module]="module === 'professional' ? 'professional' : 'fleet'"
            [active]="module === 'fleet' || module === 'professional'"
            [locale]="locale"
            [session]="state.demoSession"
            [vessel]="state.vessel"
            (vesselChange)="selectFleetVessel($event)"
            (authenticated)="demoAuthenticated = $event"
            (contextChange)="demoContext = $event"
          />
        </div>
        @if (!state.sessionReady) {
          <p role="status">
            {{
              locale === 'es'
                ? 'Esperando datos de la sesión de demostración.'
                : 'Waiting for demonstration session data.'
            }}
          </p>
        } @else {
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
              <p role="status">
                {{ locale === 'es' ? 'Previsión de demostración' : 'Demonstration forecast' }}:
                {{
                  state.weatherStatus === 'current'
                    ? locale === 'es'
                      ? 'actual'
                      : 'current'
                    : state.weatherStatus === 'stale'
                      ? locale === 'es'
                        ? 'antigua'
                        : 'stale'
                      : locale === 'es'
                        ? 'no disponible'
                        : 'unavailable'
                }}
                · {{ state.forecast?.area || '—' }}
              </p>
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
          @if (module === 'pilot') {
            <mc35-pilot
              [locale]="locale"
              [vessel]="state.vessel"
              [session]="state.demoSession"
              [sessionReady]="state.sessionReady"
              [clock]="state.clock"
              [heading]="state.position?.heading ?? null"
              [positionStatus]="state.positionStatus"
              [offline]="state.offline"
              [navigationRevision]="navigationRevision"
            />
          }
          <div
            [hidden]="
              module === 'nav' ||
              module === 'ais' ||
              module === 'weather' ||
              module === 'pilot' ||
              module === 'fleet' ||
              module === 'professional'
            "
          >
            <mc34-demo
              [module]="module"
              [locale]="locale"
              [vessel]="state.vessel"
              [session]="state.demoSession"
              [clock]="state.clock"
              [position]="state.position"
              [positionStatus]="state.positionStatus"
              [offline]="state.offline"
            />
          </div>
        }</main
    ></marea-theme>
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
  module:
    | 'nav'
    | 'ais'
    | 'weather'
    | 'hub'
    | 'sense'
    | 'display'
    | 'watch'
    | 'pilot'
    | 'fleet'
    | 'professional' = 'nav';
  readonly modules = [
    'nav',
    'ais',
    'weather',
    'hub',
    'sense',
    'display',
    'watch',
    'pilot',
    'fleet',
    'professional',
  ] as const;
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
  readonly scenarioLabels: Record<Scenario, string> = {
    NORMAL_OPERATION: 'Funcionamiento normal',
    GNSS_LOSS: 'Pérdida de GNSS',
    GNSS_RECOVERY: 'Recuperación de GNSS',
    AIS_STALE: 'AIS antiguo',
    AIS_TARGET_LOST: 'Objetivo AIS perdido',
    WEATHER_EXPIRED: 'Previsión caducada',
    WEATHER_UNAVAILABLE: 'Previsión no disponible',
    OFFLINE_MODE: 'Sin conexión',
    NETWORK_RECOVERY: 'Recuperación de conexión',
    INVALID_OBSERVATION: 'Observación inválida',
    UNAUTHORIZED_SOURCE: 'Fuente no autorizada',
    INCOMPATIBLE_CONTRACT: 'Contrato incompatible',
  };
  state = new Mc33State();
  demoAuthenticated = false;
  demoContext: { actor: string; orgId: string } | null = null;
  readonly actorLabels: Record<string, { es: string; en: string }> = {
    admin: { es: 'Administrador demo', en: 'Demo administrator' },
    installer: { es: 'Instalador', en: 'Installer' },
    integrator: { es: 'Integrador', en: 'Integrator' },
    distributor: { es: 'Distribuidor', en: 'Distributor' },
    coordinator: { es: 'Coordinador', en: 'Coordinator' },
    owner: { es: 'Propietario', en: 'Owner' },
  };
  offlineReady = false;
  private refreshRevision = 0;
  private fleetContext = false;
  pilotContext = false;
  navigationSync = '';
  navigationRevision = 0;
  private navigationQueue = Promise.resolve();
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private heartbeatSession = '';
  private heartbeatSequence = 0;
  private heartbeatPending = false;
  selectFleetVessel(snapshot: any): void {
    this.refreshRevision++;
    this.fleetContext = true;
    if (!snapshot) {
      this.state = new Mc33State();
      return;
    }
    const candidate = new Mc33State(snapshot.position?.vessel);
    if (candidate.acceptSnapshot(snapshot)) this.state = candidate;
  }
  constructor() {
    afterNextRender(() => {
      const timer = setInterval(() => void this.heartbeat(), 1500);
      this.destroyRef.onDestroy(() => clearInterval(timer));
      if (!navigator.onLine) {
        try {
          const saved = localStorage.getItem('mc33-snapshot');
          if (saved) this.state.acceptSnapshot(JSON.parse(saved));
        } catch {
          /* Storage is optional. */
        }
        this.state.setScenario('OFFLINE_MODE');
        this.changeDetector.markForCheck();
        return;
      }
      this.refreshMotion();
      void registerMc33Offline().then((ready) => {
        this.offlineReady = ready;
        this.changeDetector.markForCheck();
      });
    });
  }
  private async heartbeat(): Promise<void> {
    if (
      this.heartbeatPending ||
      !this.state.sessionReady ||
      this.state.offline ||
      !navigator.onLine
    )
      return;
    const session = this.state.demoSession;
    if (session !== this.heartbeatSession) {
      this.heartbeatSession = session;
      this.heartbeatSequence = 0;
    }
    this.heartbeatPending = true;
    try {
      await fetch('/__preview/mc35-pilot', {
        method: 'POST',
        signal: AbortSignal.timeout(2500),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'heartbeat',
          session,
          vessel: this.state.vessel,
          payload: { sequence: ++this.heartbeatSequence, issuedAt: Date.now() },
        }),
      });
    } catch {
      /* The server watchdog handles missed heartbeats. */
    } finally {
      this.heartbeatPending = false;
    }
  }
  private refreshMotion() {
    if (this.fleetContext) return;
    const revision = ++this.refreshRevision;
    this.state.clearMotion();
    fetch('/__preview/mc33-snapshot')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (
          data &&
          revision === this.refreshRevision &&
          !this.state.offline &&
          this.state.acceptSnapshot(data)
        ) {
          try {
            localStorage.setItem('mc33-snapshot', JSON.stringify(data));
          } catch {
            /* Storage is optional. */
          }
        }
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
        status:
          target.status === 'current'
            ? this.locale === 'es'
              ? 'actual'
              : 'current'
            : this.locale === 'es'
              ? 'antiguo'
              : 'stale',
      }));
  }
  changeScenario(event: Event) {
    const scenario = (event.target as HTMLSelectElement).value as Scenario;
    this.applyScenario(scenario);
  }
  private applyScenario(scenario: Scenario) {
    const revision = ++this.refreshRevision;
    const session = this.state.demoSession;
    const vessel = this.state.vessel;
    this.state.setScenario(scenario);
    if (
      !this.pilotContext &&
      !this.fleetContext &&
      ['NETWORK_RECOVERY', 'NORMAL_OPERATION', 'GNSS_RECOVERY'].includes(scenario)
    ) {
      if (navigator.onLine) this.refreshMotion();
      else this.state.setScenario('OFFLINE_MODE');
      return;
    }
    if (!navigator.onLine || !this.state.sessionReady) {
      this.navigationSync =
        this.locale === 'es'
          ? 'Escenario solo local; servidor no sincronizado.'
          : 'Local scenario only; server not synchronized.';
      return;
    }
    this.navigationQueue = this.navigationQueue.then(async () => {
      try {
        const response = await fetch('/__preview/mc35-navigation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session, vessel, scenario }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error('NAVIGATION_UNAVAILABLE');
        if (revision !== this.refreshRevision || this.state.demoSession !== session) return;
        if (result.snapshot) {
          const recovered = new Mc33State(vessel);
          if (!recovered.acceptSnapshot(result.snapshot)) throw new Error('INVALID_SNAPSHOT');
          recovered.scenario = scenario;
          this.state = recovered;
        }
        this.navigationRevision++;
        this.navigationSync =
          this.locale === 'es'
            ? 'Navegación sincronizada con servidor simulado.'
            : 'Navigation synchronized with simulated server.';
      } catch {
        if (revision === this.refreshRevision)
          this.navigationSync =
            this.locale === 'es'
              ? 'Navegación solo local; sincronización fallida.'
              : 'Local navigation only; synchronization failed.';
      } finally {
        this.changeDetector.markForCheck();
      }
    });
  }
  @HostListener('window:offline') onOffline() {
    this.refreshRevision++;
    this.state.setScenario('OFFLINE_MODE');
  }
  @HostListener('window:online') onOnline() {
    if (this.pilotContext || this.fleetContext) this.applyScenario('NETWORK_RECOVERY');
    else {
      this.state.setScenario('NETWORK_RECOVERY');
      this.refreshMotion();
    }
    void this.heartbeat();
  }
}
