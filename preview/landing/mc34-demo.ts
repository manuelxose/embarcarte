import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { MC34_SCENARIOS, Mc34Scenario, Mc34Scenarios } from './mc34-scenarios';
import { testMc34Isolation } from './mc34-isolation';
import { Mc34Display } from './mc34-display';
import type { Position } from './mc33-state';

@Component({
  selector: 'mc34-demo',
  imports: [Mc34Display],
  template: `
    <p>
      {{
        locale === 'es'
          ? 'Simulación local: sin hardware ni notificaciones reales.'
          : 'Local simulation: no hardware or real notifications.'
      }}
    </p>
    <label for="mc34-scenario">{{ locale === 'es' ? 'Escenario MC-34' : 'MC-34 scenario' }}</label>
    <select id="mc34-scenario" [value]="simulation.scenario" (change)="setScenario($event)">
      @for (scenario of scenarios; track scenario) {
        <option [value]="scenario">
          {{ locale === 'es' ? scenarioLabels[scenario] : scenario.replaceAll('_', ' ') }}
        </option>
      }
    </select>
    <p>
      {{
        locale === 'es'
          ? 'Cambiar de escenario reinicia los datos y alertas de la simulación local.'
          : 'Changing scenarios resets local simulation data and alerts.'
      }}
    </p>
    @if (module === 'display') {
      <mc34-display
        [locale]="locale"
        [vessel]="vessel"
        [position]="position"
        [positionStatus]="positionStatus"
        [readings]="displayReadings"
        [connected]="simulation.displayConnected"
        (connectionChange)="simulation.displayConnected = $event"
      />
    } @else if (module === 'hub') {
      <h2>HUB · SIM-HUB</h2>
      <p [attr.data-state]="hub.read().status">
        {{ vessel }} · SIM-SENSE · speed · {{ statusLabel(hub.read().status) }}
      </p>
      <p>
        {{ locale === 'es' ? 'Aceptadas / rechazadas' : 'Accepted / rejected' }}:
        {{ hub.read().accepted }} / {{ hub.read().rejected }}
      </p>
      <p>{{ hub.read().error || (locale === 'es' ? 'Sin errores' : 'No errors') }}</p>
      <p role="status">{{ admissionLabel }}</p>
      <p>{{ hub.read().latest?.observedAt || '—' }}</p>
      <button type="button" (click)="toggleGateway()">
        {{
          hub.read().gatewayConnected
            ? locale === 'es'
              ? 'Desconectar HUB'
              : 'Disconnect HUB'
            : locale === 'es'
              ? 'Conectar HUB'
              : 'Connect HUB'
        }}
      </button>
      <button type="button" (click)="toggleSource()">
        {{
          hub.read().sourceConnected
            ? locale === 'es'
              ? 'Desconectar fuente'
              : 'Disconnect source'
            : locale === 'es'
              ? 'Conectar fuente'
              : 'Connect source'
        }}
      </button>
      <button type="button" (click)="checkIsolation()">
        {{ locale === 'es' ? 'Comprobar aislamiento simulado' : 'Check simulated isolation' }}
      </button>
      @if (isolationResult) {
        <p role="status" data-testid="isolation-result">
          {{
            isolationResult.rejected && isolationResult.unchanged
              ? locale === 'es'
                ? 'Observación entre embarcaciones rechazada; estados intactos.'
                : 'Cross-vessel observation rejected; states unchanged.'
              : locale === 'es'
                ? 'Falló el diagnóstico de aislamiento.'
                : 'Isolation diagnostic failed.'
          }}
          · {{ isolationResult.reason }}
        </p>
      }
    } @else if (module === 'sense') {
      <h2>SENSE · SIM-SPEED</h2>
      <p [attr.data-state]="hub.read().status">
        {{ statusLabel(hub.read().status) }} · SIM-SENSE ·
        {{ hub.read().latest?.observedAt || '-' }}
      </p>
      <p>{{ hub.read().latest?.value ?? '—' }} m/s</p>
      <label for="mc34-speed">{{
        locale === 'es' ? 'Velocidad simulada (m/s)' : 'Simulated speed (m/s)'
      }}</label>
      <input
        id="mc34-speed"
        type="number"
        min="0"
        [value]="speed"
        (input)="speed = +$any($event.target).value"
      />
      <button type="button" (click)="submit()">
        {{ locale === 'es' ? 'Enviar medición' : 'Submit measurement' }}
      </button>
      <button type="button" (click)="submit(true)">
        {{ locale === 'es' ? 'Simular dato inválido' : 'Simulate invalid data' }}
      </button>
      <button type="button" (click)="toggleSource()">
        {{ locale === 'es' ? 'Cambiar conexión del sensor' : 'Toggle sensor connection' }}
      </button>
      <h3>{{ locale === 'es' ? 'Historial sintético' : 'Synthetic history' }}</h3>
      <ul>
        @for (reading of hub.read().history; track reading.id) {
          <li>{{ reading.observedAt }} · {{ reading.value }} {{ reading.unit }}</li>
        }
      </ul>
    } @else {
      <h2>WATCH</h2>
      <p [attr.data-state]="watchStatus">
        {{ vessel }} · {{ statusLabel(watchStatus) }} · {{ watch.lastUpdate || '-' }}
      </p>
      <p>
        {{ locale === 'es' ? 'Última medición monitorizada' : 'Last monitored reading' }}:
        {{ watch.measurement?.value ?? '—' }} m/s
      </p>
      <button type="button" [disabled]="offline" (click)="watch.connected = !watch.connected">
        {{
          watch.connected
            ? locale === 'es'
              ? 'Desconectar monitor'
              : 'Disconnect monitor'
            : locale === 'es'
              ? 'Conectar monitor'
              : 'Connect monitor'
        }}
      </button>
      <button type="button" (click)="speed = 6; submit()">
        {{ locale === 'es' ? 'Activar alerta simulada' : 'Trigger simulated alert' }}
      </button>
      <h3>{{ locale === 'es' ? 'Historial de alertas' : 'Alert history' }}</h3>
      @for (alert of watch.alerts; track alert.id) {
        <p [attr.data-delivery]="alert.delivery" [attr.data-acknowledged]="alert.acknowledged">
          {{ alert.id }} · {{ locale === 'es' ? 'aviso' : alert.severity }} ·
          {{
            alert.acknowledged
              ? locale === 'es'
                ? 'reconocida'
                : 'acknowledged'
              : locale === 'es'
                ? 'pendiente'
                : 'pending'
          }}
          · {{ statusLabel(alert.delivery) }}
        </p>
        <button type="button" (click)="watch.acknowledge(alert.id, 'ack-' + alert.id, identity)">
          {{ locale === 'es' ? 'Reconocer' : 'Acknowledge' }}
        </button>
        <button type="button" (click)="watch.deliver(alert.id, identity, false)">
          {{ locale === 'es' ? 'Simular fallo de entrega' : 'Simulate delivery failure' }}
        </button>
        <button type="button" (click)="watch.deliver(alert.id, identity, true)">
          {{ locale === 'es' ? 'Reintentar entrega local' : 'Retry local delivery' }}
        </button>
      }
    }
  `,
  styles: [
    `
      :host {
        display: block;
        margin-block: 1.5rem;
      }
      button,
      input,
      select {
        font: inherit;
      }
      button {
        margin: 0.3rem 0.5rem 0.3rem 0;
        padding: 0.65rem 0.85rem;
        border: 1px solid #315676;
        border-radius: 0.35rem;
        color: #17365d;
        background: white;
        cursor: pointer;
      }
      button:focus-visible,
      input:focus-visible,
      select:focus-visible {
        outline: 3px solid #df8b22;
        outline-offset: 2px;
      }
      input {
        display: block;
        max-width: 100%;
        margin-block: 0.5rem;
        padding: 0.5rem;
      }
      h2 {
        margin-block: 1.25rem 0.5rem;
      }
      p,
      li {
        overflow-wrap: anywhere;
      }
    `,
  ],
})
export class Mc34Demo implements OnChanges {
  @Input() locale: 'es' | 'en' = 'es';
  @Input() module = 'hub';
  @Input() vessel = '';
  @Input() session = '';
  @Input() clock = '';
  @Input() position: Position | null = null;
  @Input() positionStatus: 'CURRENT' | 'STALE' | 'UNAVAILABLE' = 'UNAVAILABLE';
  @Input() offline = false;
  speed = 2;
  admissionMessage = '';
  get admissionLabel(): string {
    if (this.locale === 'en') return this.admissionMessage;
    const labels: Record<string, string> = {
      'LOCAL SIMULATION · OFFLINE': 'Simulación local · sin conexión',
      'LOCAL VALIDATION': 'Validación local de simulación',
      'MC-32 · REJECTED': 'MC-32 · entrada rechazada',
      'MC-32 · SIMULATED SERVER ADMISSION': 'MC-32 · admisión simulada en servidor',
      'MC-32 · UNAVAILABLE': 'MC-32 · no disponible',
    };
    return labels[this.admissionMessage] ?? this.admissionMessage;
  }
  private revision = 0;
  private readonly changeDetector = inject(ChangeDetectorRef);
  isolationResult: ReturnType<typeof testMc34Isolation> | null = null;
  readonly scenarios = MC34_SCENARIOS;
  readonly scenarioLabels: Record<Mc34Scenario, string> = {
    NORMAL_OPERATION: 'Funcionamiento normal',
    HUB_DISCONNECTED: 'HUB desconectado',
    HUB_RECOVERY: 'Recuperación de HUB',
    SENSOR_DISCONNECTED: 'Sensor desconectado',
    SENSOR_INVALID: 'Dato de sensor inválido',
    SENSOR_STALE: 'Dato de sensor antiguo',
    SENSOR_RECOVERY: 'Recuperación del sensor',
    DISPLAY_CONNECTION_LOST: 'DISPLAY desconectado',
    DISPLAY_RECOVERY: 'Recuperación de DISPLAY',
    WATCH_ALERT_TRIGGERED: 'Alerta WATCH activada',
    WATCH_ALERT_ACKNOWLEDGED: 'Alerta WATCH reconocida',
    WATCH_NETWORK_LOSS: 'WATCH sin conexión',
    WATCH_NOTIFICATION_FAILED: 'Entrega simulada fallida',
    WATCH_RECOVERY: 'Recuperación de WATCH',
    UNAUTHORIZED_SOURCE: 'Fuente no autorizada',
    INVALID_CAPABILITY: 'Capacidad no admitida',
    CONTRACT_INCOMPATIBLE: 'Contrato incompatible',
  };
  simulation = new Mc34Scenarios('placeholder', 'placeholder', 0);
  get hub() {
    return this.simulation.hub;
  }
  get watch() {
    return this.simulation.watch;
  }
  get identity() {
    return this.simulation.identity;
  }
  get watchStatus() {
    return this.offline || this.hub.read().status === 'disconnected'
      ? 'unavailable'
      : this.hub.read().status !== 'normal'
        ? 'stale'
        : this.watch.status(this.now());
  }
  statusLabel(value: string): string {
    const labels: Record<string, string> = {
      normal: 'normal',
      current: 'actual',
      stale: 'antiguo',
      invalid: 'inválido',
      disconnected: 'desconectado',
      unavailable: 'no disponible',
      pending: 'pendiente',
      failed: 'fallida',
      delivered: 'entregada',
    };
    return this.locale === 'es' ? (labels[value] ?? value) : value;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      this.session &&
      (this.session !== this.identity.session || this.vessel !== this.identity.vessel)
    ) {
      this.simulation = new Mc34Scenarios(this.vessel, this.session, Date.parse(this.clock));
    }
    if (changes['offline']) this.watch.connected = !this.offline;
  }
  now(): number {
    return this.simulation.time;
  }
  async submit(invalid = false): Promise<void> {
    if (invalid || this.offline) {
      this.simulation.submit(invalid ? -1 : this.speed);
      this.admissionMessage = this.offline ? 'LOCAL SIMULATION · OFFLINE' : 'LOCAL VALIDATION';
      return;
    }
    const revision = ++this.revision;
    const simulation = this.simulation;
    const value = this.speed;
    try {
      const response = await fetch('/__preview/mc34-motion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value, session: this.session }),
      });
      const result = await response.json();
      if (revision !== this.revision || simulation !== this.simulation || this.offline) return;
      if (
        !response.ok ||
        result.unit !== 'm/s' ||
        typeof result.value !== 'number' ||
        !Number.isFinite(result.value) ||
        result.provenance?.boundary !== 'MC32_SYNTHETIC_SERVER'
      ) {
        this.admissionMessage = 'MC-32 · REJECTED';
      } else {
        simulation.submit(result.value);
        this.admissionMessage = 'MC-32 · SIMULATED SERVER ADMISSION';
      }
    } catch {
      if (revision === this.revision) this.admissionMessage = 'MC-32 · UNAVAILABLE';
    } finally {
      this.changeDetector.markForCheck();
    }
  }
  setScenario(event: Event): void {
    this.revision++;
    this.simulation.apply((event.target as HTMLSelectElement).value as Mc34Scenario);
    if (this.offline) this.watch.connected = false;
  }
  checkIsolation(): void {
    this.isolationResult = testMc34Isolation(this.simulation);
  }
  toggleGateway(): void {
    this.hub.read().gatewayConnected ? this.hub.disconnectGateway() : this.hub.connectGateway();
  }
  toggleSource(): void {
    this.hub.read().sourceConnected ? this.hub.disconnectSource() : this.hub.connectSource();
  }
  get displayReadings() {
    const data = this.hub.read();
    return data.latest
      ? [
          {
            label: 'SIM-SPEED',
            value: data.latest.value,
            unit: data.latest.unit,
            source: data.latest.sourceId,
            observedAt: data.latest.observedAt,
            status:
              data.status === 'normal'
                ? ('current' as const)
                : data.status === 'stale'
                  ? ('stale' as const)
                  : ('unavailable' as const),
          },
        ]
      : [];
  }
}
