import { Component, Input, OnChanges } from '@angular/core';
import { Mc34Hub, SenseSample } from './mc34-hub';
import { Mc34Watch, WatchIdentity } from './mc34-watch';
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
    @if (module === 'display') {
      <mc34-display
        [locale]="locale"
        [vessel]="vessel"
        [position]="position"
        [positionStatus]="positionStatus"
        [readings]="displayReadings"
        [connected]="displayConnected"
        (connectionChange)="displayConnected = $event"
      />
    } @else if (module === 'hub') {
      <h2>HUB · SIM-HUB</h2>
      <p>{{ vessel }} · SIM-SENSE · speed · {{ hub.read().status }}</p>
      <p>
        {{ locale === 'es' ? 'Aceptadas / rechazadas' : 'Accepted / rejected' }}:
        {{ hub.read().accepted }} / {{ hub.read().rejected }}
      </p>
      <p>{{ hub.read().error || (locale === 'es' ? 'Sin errores' : 'No errors') }}</p>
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
    } @else if (module === 'sense') {
      <h2>SENSE · SIM-SPEED</h2>
      <p>{{ hub.read().status }} · SIM-SENSE · {{ hub.read().latest?.observedAt || '—' }}</p>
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
      <p>{{ vessel }} · {{ watch.status(now()) }} · {{ watch.lastUpdate || '—' }}</p>
      <p>
        {{ locale === 'es' ? 'Última medición monitorizada' : 'Last monitored reading' }}:
        {{ watch.measurement?.value ?? '—' }} m/s
      </p>
      <button type="button" (click)="watch.connected = !watch.connected">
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
        <p>
          {{ alert.id }} · {{ alert.severity }} ·
          {{ alert.acknowledged ? 'acknowledged' : 'pending' }} · {{ alert.delivery }}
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
})
export class Mc34Demo implements OnChanges {
  @Input() locale: 'es' | 'en' = 'es';
  @Input() module = 'hub';
  @Input() vessel = '';
  @Input() session = '';
  @Input() clock = '';
  @Input() position: Position | null = null;
  @Input() positionStatus: 'CURRENT' | 'STALE' | 'UNAVAILABLE' = 'UNAVAILABLE';
  displayConnected = true;
  speed = 2;
  private sequence = 0;
  identity: WatchIdentity = { vessel: '', session: '', sourceId: 'SIM-SENSE' };
  hub = new Mc34Hub('', '', () => this.now());
  watch = new Mc34Watch(this.identity);

  ngOnChanges(): void {
    if (
      this.session &&
      (this.session !== this.identity.session || this.vessel !== this.identity.vessel)
    ) {
      this.identity = { vessel: this.vessel, session: this.session, sourceId: 'SIM-SENSE' };
      this.hub = new Mc34Hub(this.vessel, this.session, () => this.now());
      this.watch = new Mc34Watch(this.identity);
      this.sequence = 0;
      this.submit();
    }
  }
  now(): number {
    return Date.parse(this.clock) + this.sequence * 1000;
  }
  submit(invalid = false): void {
    const sample: SenseSample = {
      version: 1,
      id: `sense-${++this.sequence}`,
      vessel: this.vessel,
      session: this.session,
      sourceId: 'SIM-SENSE',
      sensorId: 'SIM-SPEED',
      kind: 'speed',
      value: invalid ? -1 : this.speed,
      unit: 'm/s',
      observedAt: new Date(this.now()).toISOString(),
    };
    if (this.hub.submit(sample)) this.watch.ingest(sample, this.identity, this.now());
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
