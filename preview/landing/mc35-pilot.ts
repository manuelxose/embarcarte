import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import type { PilotCommand, PilotHealth, PilotMode } from './mc35-pilot-model';
import { MC35_PILOT_SCENARIOS } from './mc35-pilot-scenarios';

type PilotSnapshot = {
  mode: PilotMode;
  heading: number;
  target: number | null;
  reason: string;
  health: PilotHealth;
  history: string[];
};

@Component({
  selector: 'mc35-pilot',
  template: `
    <h2>PILOT</h2>
    <p>
      {{
        locale === 'es'
          ? 'Simulación local; sin gobierno físico ni uso a bordo.'
          : 'Local simulation; no physical steering or vessel use.'
      }}
    </p>
    @if (pilot; as p) {
      <p>
        {{ vessel }} · {{ p.mode }} ·
        {{ locale === 'es' ? 'Rumbo simulado' : 'Simulated heading' }}: {{ p.heading.toFixed(1) }}°
        · {{ locale === 'es' ? 'Objetivo' : 'Target' }}: {{ p.target ?? '—' }}
      </p>
      <p role="status">
        {{
          error ||
            p.reason ||
            (healthy(p.health)
              ? locale === 'es'
                ? 'Requisitos presentes'
                : 'Prerequisites present'
              : locale === 'es'
                ? 'Requisitos pendientes'
                : 'Prerequisites missing')
        }}
      </p>
      <fieldset [disabled]="busy">
        <label class="supervisor"
          ><input type="checkbox" [checked]="supervisor" (change)="setSupervisor($event)" />
          {{
            locale === 'es' ? 'Supervisión simulada presente' : 'Simulated supervision present'
          }}</label
        >
        <label for="pilot-fault">{{
          locale === 'es' ? 'Fallo simulado' : 'Simulated fault'
        }}</label>
        <select id="pilot-fault" [value]="fault" (change)="setFault($event)">
          <option value="">{{ locale === 'es' ? 'Ninguno' : 'None' }}</option>
          <option value="gnss">GNSS</option>
          <option value="headingFresh">
            {{ locale === 'es' ? 'Rumbo caducado' : 'Stale heading' }}
          </option>
          <option value="sensor">SENSE</option>
          <option value="hub">HUB</option>
          <option value="communications">
            {{ locale === 'es' ? 'Comunicación' : 'Communication' }}
          </option>
          <option value="watchdog">Watchdog</option>
        </select>
        <label for="pilot-scenario">{{
          locale === 'es' ? 'Escenario determinista' : 'Deterministic scenario'
        }}</label>
        <select
          id="pilot-scenario"
          [value]="scenario"
          (change)="scenario = $any($event.target).value"
        >
          @for (item of scenarios; track item) {
            <option [value]="item">{{ item }}</option>
          }
        </select>
        <button type="button" (click)="runScenario()">
          {{ locale === 'es' ? 'Ejecutar escenario' : 'Run scenario' }}
        </button>
        <div class="pilot-actions">
          <button type="button" (click)="send('prepare')">
            {{ locale === 'es' ? 'Preparar' : 'Prepare' }}
          </button>
          <button type="button" (click)="send('arm')">
            {{ locale === 'es' ? 'Activar simulación' : 'Arm simulation' }}
          </button>
          <label for="pilot-target">{{
            locale === 'es' ? 'Rumbo objetivo' : 'Target heading'
          }}</label>
          <input
            id="pilot-target"
            type="number"
            min="0"
            max="359"
            [value]="target"
            (input)="target = +$any($event.target).value"
          />
          <button type="button" (click)="send('target')">
            {{ locale === 'es' ? 'Fijar objetivo' : 'Set target' }}
          </button>
          <button type="button" (click)="request('advance')">
            {{ locale === 'es' ? 'Avanzar simulación' : 'Advance simulation' }}
          </button>
          <button type="button" (click)="send('override')">
            {{ locale === 'es' ? 'Control manual' : 'Manual override' }}
          </button>
          <button class="stop" type="button" (click)="send('stop')">
            {{ locale === 'es' ? 'Parada de software' : 'Software stop' }}
          </button>
          <button type="button" (click)="send('recover')">
            {{ locale === 'es' ? 'Recuperar' : 'Recover' }}
          </button>
          <button type="button" (click)="send('disarm')">
            {{ locale === 'es' ? 'Desactivar' : 'Disarm' }}
          </button>
        </div>
        <h3>{{ locale === 'es' ? 'Historial local' : 'Local history' }}</h3>
        <ol>
          @for (entry of p.history; track $index) {
            <li>{{ entry }}</li>
          }
        </ol>
      </fieldset>
    } @else {
      <p role="status">
        {{
          error ||
            (locale === 'es'
              ? 'Se requieren sesión y rumbo simulado válidos.'
              : 'A valid session and simulated heading are required.')
        }}
      </p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      fieldset {
        display: grid;
        gap: 0.75rem;
        min-width: 0;
        width: 100%;
        box-sizing: border-box;
        padding: 1rem;
        border: 1px solid #b7cbd7;
      }
      label {
        display: block;
        font-weight: 600;
      }
      .supervisor {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        min-height: 44px;
      }
      input[type='checkbox'] {
        width: 24px;
        height: 24px;
        flex: none;
      }
      button,
      input,
      select {
        box-sizing: border-box;
        min-width: 0;
        font: inherit;
        color: #17365d;
      }
      button,
      input[type='number'],
      select {
        min-height: 44px;
        max-width: 100%;
        padding: 0.55rem 0.75rem;
        border: 1px solid #47718b;
        border-radius: 3px;
        background: white;
      }
      button {
        cursor: pointer;
        text-align: center;
      }
      .stop {
        border-color: #8b3e28;
        color: #732c19;
        font-weight: 700;
      }
      :is(button, input, select):focus-visible {
        outline: 3px solid #1776ad;
        outline-offset: 2px;
      }
      .pilot-actions {
        display: grid;
        min-width: 0;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
        gap: 0.75rem;
      }
      .pilot-actions label,
      .pilot-actions input {
        grid-column: 1 / -1;
      }
      fieldset > *,
      .pilot-actions > * {
        min-width: 0;
      }
      select {
        width: 100%;
      }
      ol {
        margin: 0;
        padding-inline-start: 1.5rem;
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class Mc35PilotComponent implements OnChanges {
  @Input() locale: 'es' | 'en' = 'es';
  @Input() vessel = '';
  @Input() session = '';
  @Input() sessionReady = false;
  @Input() clock = '';
  @Input() heading: number | null = null;
  @Input() positionStatus = 'UNAVAILABLE';
  @Input() offline = false;
  @Input() navigationRevision = 0;
  pilot: PilotSnapshot | null = null;
  error = '';
  busy = false;
  supervisor = false;
  fault = '';
  target = 0;
  readonly scenarios = MC35_PILOT_SCENARIOS;
  scenario: string = MC35_PILOT_SCENARIOS[0];
  private sequence = 0;
  private context = '';
  private readonly changes = inject(ChangeDetectorRef);

  ngOnChanges(changes: SimpleChanges): void {
    const key = `${this.vessel}\0${this.session}`;
    if (!this.sessionReady || !this.vessel || !this.session || this.offline) {
      this.pilot = null;
      this.context = '';
      return;
    }
    if (key !== this.context) {
      this.context = key;
      this.supervisor = false;
      this.fault = '';
      void this.request('simulation', { supervisor: false, fault: '' });
    } else if (changes['navigationRevision']) {
      void this.request('read');
    }
  }
  setSupervisor(event: Event): void {
    this.supervisor = (event.target as HTMLInputElement).checked;
    void this.request('simulation', { supervisor: this.supervisor, fault: this.fault });
  }
  setFault(event: Event): void {
    this.fault = (event.target as HTMLSelectElement).value;
    void this.request('simulation', { supervisor: this.supervisor, fault: this.fault });
  }
  healthy(health: PilotHealth): boolean {
    return Object.values(health).every((value) => value === true);
  }
  send(type: PilotCommand['type']): void {
    void this.request('command', {
      id: `pilot-${++this.sequence}-${crypto.randomUUID()}`,
      issuedAt: Date.now(),
      type,
      target: this.target,
    });
  }
  runScenario(): void {
    void this.request('scenario', { scenario: this.scenario, operation: crypto.randomUUID() });
  }
  async request(action: string, payload?: unknown): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const context = this.context;
    try {
      const response = await fetch('/__preview/mc35-pilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, session: this.session, vessel: this.vessel, payload }),
      });
      const result = await response.json();
      if (!response.ok || result.error) throw new Error('PILOT_UNAVAILABLE');
      if (this.context !== context) return;
      this.pilot = action === 'command' || action === 'scenario' ? result.state : result;
      this.error =
        action === 'command' && !result.accepted
          ? this.locale === 'es'
            ? 'Comando rechazado'
            : 'Command rejected'
          : '';
    } catch {
      if (this.context !== context) return;
      if (action !== 'scenario') this.pilot = null;
      this.error =
        action === 'scenario'
          ? this.locale === 'es'
            ? 'Escenario rechazado: active la simulación sana.'
            : 'Scenario rejected: activate a healthy simulation.'
          : 'PILOT_UNAVAILABLE';
    } finally {
      this.busy = false;
      this.changes.markForCheck();
    }
  }
}
