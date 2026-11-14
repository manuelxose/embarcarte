import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  inject,
} from '@angular/core';
import { CONFIGURATOR_QUESTIONS } from '../../src/app/marea-catalog/data/configurator.generated';
import { BUNDLES } from '../../src/app/marea-catalog/data/bundle-comparison';
import { GOVERNANCE_SNAPSHOT } from '../../src/app/marea-catalog/governance/governance-facts';
import { MC35_QUESTION_ES } from './mc35-question-es';

type Vessel = { id: string; status: string };
const VESSEL_STATUS_LABELS: Record<string, { es: string; en: string }> = {
  CURRENT: { es: 'Actual', en: 'Current' },
  DEGRADED: { es: 'Degradado', en: 'Degraded' },
  UNAVAILABLE: { es: 'No disponible', en: 'Unavailable' },
};
const BILLING_STATUS_LABELS: Record<string, { es: string; en: string }> = {
  ACTIVE: { es: 'Activo', en: 'Active' },
  INACTIVE: { es: 'Inactivo', en: 'Inactive' },
  PAYMENT_FAILED: { es: 'Pago fallido', en: 'Payment failed' },
  CANCELLED: { es: 'Cancelado', en: 'Cancelled' },
  SIMULATED_PAID: { es: 'Pago simulado confirmado', en: 'Simulated payment confirmed' },
  SIMULATED_FAILED: { es: 'Pago simulado fallido', en: 'Simulated payment failed' },
};
type Subscription = {
  plan: string;
  status: string;
  entitlement: string;
  periodEnd: number;
  version: number;
  invoices: { id: string; status: string }[];
};
type Lead = {
  id: string;
  vesselId: string;
  assignee: string | null;
  stage: string;
  families: string[];
  readiness: { family: string; orderability: string; missing: string[] }[];
  configuration: { outcome: string; bundleId: string } | null;
  lines: { family: string; syntheticUnits: number; candidateId?: string }[];
  lineGovernance: {
    identityKind: string;
    orderability: string;
    compatibility: string;
    quoteState: string;
    missing: string[];
    unresolved: string[];
  }[];
  history: string[];
};

@Component({
  selector: 'mc35-workspace',
  template: `
    <p class="notice">
      {{
        locale === 'es'
          ? 'Demostración sintética: sin pedidos, pagos ni instalaciones reales.'
          : 'Synthetic demonstration: no real orders, payments or installations.'
      }}
    </p>
    @if (!token) {
      <label for="mc35-actor">{{
        locale === 'es' ? 'Perfil ficticio' : 'Fictional profile'
      }}</label>
      <select
        id="mc35-actor"
        [value]="actor"
        (change)="actor = $any($event.target).value"
        [disabled]="busy"
      >
        <option value="admin">
          {{ locale === 'es' ? 'Administrador demo' : 'Demo administrator' }}
        </option>
        <option value="installer">{{ locale === 'es' ? 'Instalador' : 'Installer' }}</option>
        <option value="integrator">{{ locale === 'es' ? 'Integrador' : 'Integrator' }}</option>
        <option value="distributor">{{ locale === 'es' ? 'Distribuidor' : 'Distributor' }}</option>
        <option value="coordinator">{{ locale === 'es' ? 'Coordinador' : 'Coordinator' }}</option>
        <option value="owner">{{ locale === 'es' ? 'Propietario' : 'Owner' }}</option>
      </select>
      <label for="mc35-credential">{{
        locale === 'es' ? 'Credencial de demo' : 'Demo credential'
      }}</label>
      <input
        id="mc35-credential"
        type="password"
        autocomplete="off"
        [value]="credential"
        (input)="credential = $any($event.target).value"
      />
      <p>
        {{
          locale === 'es'
            ? 'Perfiles de prueba: no son cuentas reales ni autenticación de producción.'
            : 'Test profiles: not real accounts or production authentication.'
        }}
      </p>
      <button type="button" (click)="start()" [disabled]="!session || busy">
        {{ locale === 'es' ? 'Iniciar sesión simulada' : 'Start simulated session' }}
      </button>
    } @else {
      <button type="button" (click)="logout()" [disabled]="busy">
        {{ locale === 'es' ? 'Cerrar sesión' : 'Log out' }}
      </button>
      <label for="mc35-org">{{
        locale === 'es' ? 'Organización simulada' : 'Simulated organization'
      }}</label>
      <select
        id="mc35-org"
        [value]="orgId"
        (change)="switchOrg($any($event.target).value)"
        [disabled]="busy"
      >
        @for (org of organizations; track org) {
          <option [value]="org">{{ org }}</option>
        }
      </select>
      @if (module === 'fleet') {
        <h2>FLEET</h2>
        <label for="mc35-filter">{{ locale === 'es' ? 'Filtrar estado' : 'Filter status' }}</label>
        <select id="mc35-filter" (change)="filter = $any($event.target).value">
          <option value="">{{ locale === 'es' ? 'Todos' : 'All' }}</option>
          <option value="CURRENT">{{ vesselStatus('CURRENT') }}</option>
          <option value="DEGRADED">{{ vesselStatus('DEGRADED') }}</option>
          <option value="UNAVAILABLE">{{ vesselStatus('UNAVAILABLE') }}</option>
        </select>
        <table>
          <caption>
            {{
              locale === 'es' ? 'Embarcaciones autorizadas' : 'Authorized vessels'
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">{{ locale === 'es' ? 'Embarcación' : 'Vessel' }}</th>
              <th scope="col">{{ locale === 'es' ? 'Estado' : 'Status' }}</th>
              <th scope="col">{{ locale === 'es' ? 'Selección' : 'Selection' }}</th>
            </tr>
          </thead>
          <tbody>
            @for (item of vessels; track item.id) {
              @if (!filter || filter === item.status) {
                <tr>
                  <td>{{ item.id }}</td>
                  <td>{{ vesselStatus(item.status) }}</td>
                  <td>
                    <button
                      type="button"
                      [attr.aria-label]="(locale === 'es' ? 'Inspeccionar ' : 'Inspect ') + item.id"
                      (click)="selectVessel(item.id)"
                    >
                      {{ locale === 'es' ? 'Ver' : 'View' }}
                    </button>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
        @if (selectedVessel) {
          <h3>{{ selectedVessel.id }}</h3>
          <p>
            {{
              selectedVessel.telemetry
                ? locale === 'es'
                  ? 'Telemetría simulada disponible'
                  : 'Simulated telemetry available'
                : locale === 'es'
                  ? 'Telemetría no disponible'
                  : 'Telemetry unavailable'
            }}
          </p>
          @if (selectedVessel.telemetry?.pilot; as pilot) {
            <p>PILOT · {{ pilot.mode }} · {{ pilot.reason }}</p>
          }
          <h4>{{ locale === 'es' ? 'Alertas simuladas' : 'Simulated alerts' }}</h4>
          <ul>
            @for (alert of selectedVessel.telemetry?.alerts ?? []; track alert.id) {
              <li>
                {{ alert.id }} · {{ alert.mode }} · {{ alert.reason }} ·
                {{
                  alert.acknowledged
                    ? locale === 'es'
                      ? 'reconocida'
                      : 'acknowledged'
                    : locale === 'es'
                      ? 'pendiente'
                      : 'pending'
                }}
              </li>
            } @empty {
              <li>{{ locale === 'es' ? 'Sin alertas disponibles' : 'No alerts available' }}</li>
            }
          </ul>
        }
        @if (subscription; as sub) {
          <h3>
            {{
              locale === 'es'
                ? 'Suscripción y facturación simuladas'
                : 'Simulated subscription and billing'
            }}
          </h3>
          <p>
            {{ sub.plan }} ·
            {{ locale === 'es' ? 'Estado de suscripción' : 'Subscription status' }}:
            {{ billingStatus(sub.status) }} · {{ locale === 'es' ? 'Derecho' : 'Entitlement' }}:
            {{ billingStatus(sub.entitlement) }} ·
            {{ locale === 'es' ? 'Fin de periodo' : 'Period ends' }}: {{ date(sub.periodEnd) }}
          </p>
          <button type="button" (click)="billingEvent('PAYMENT_SUCCESS')">
            {{ locale === 'es' ? 'Simular pago correcto' : 'Simulate successful payment' }}
          </button>
          <button type="button" (click)="billingEvent('PAYMENT_FAILURE')">
            {{ locale === 'es' ? 'Simular fallo de pago' : 'Simulate payment failure' }}
          </button>
          <button type="button" (click)="billingEvent('CHANGE_PLAN')">
            {{ locale === 'es' ? 'Cambiar plan simulado' : 'Change simulated plan' }}
          </button>
          <button type="button" (click)="billingEvent('CANCEL')">
            {{
              locale === 'es' ? 'Cancelar suscripción simulada' : 'Cancel simulated subscription'
            }}
          </button>
          <ul>
            @for (invoice of sub.invoices; track invoice.id) {
              <li>{{ invoice.id }} · {{ billingStatus(invoice.status) }}</li>
            } @empty {
              <li>{{ locale === 'es' ? 'Sin registros de facturación' : 'No billing records' }}</li>
            }
          </ul>
        }
      } @else {
        <h2>{{ locale === 'es' ? 'Canal profesional' : 'Professional workspace' }}</h2>
        <p>
          {{
            locale === 'es'
              ? 'Solicitud, revisión y presupuesto condicional de demostración; ningún SKU o precio queda aprobado.'
              : 'Demonstration request, review and conditional draft; no SKU or price is approved.'
          }}
        </p>
        <label for="mc35-vessel">{{
          locale === 'es' ? 'Embarcación autorizada' : 'Authorized vessel'
        }}</label>
        <select
          id="mc35-vessel"
          [value]="leadVessel"
          (change)="leadVessel = $any($event.target).value"
        >
          @for (item of vessels; track item.id) {
            <option [value]="item.id">{{ item.id }}</option>
          }
        </select>
        <label for="mc35-requirements">{{
          locale === 'es' ? 'Necesidades de la embarcación' : 'Vessel requirements'
        }}</label>
        <textarea
          id="mc35-requirements"
          maxlength="500"
          [value]="requirements"
          (input)="requirements = $any($event.target).value"
        ></textarea>
        <fieldset>
          <legend>{{ locale === 'es' ? 'Familias de interés' : 'Families of interest' }}</legend>
          @for (family of families; track family) {
            <label class="check"
              ><input
                type="checkbox"
                [checked]="selectedFamilies.includes(family)"
                (change)="toggleFamily(family, $any($event.target).checked)"
              />
              {{ family }}</label
            >
          }
        </fieldset>
        <button type="button" (click)="createLead()" [disabled]="busy">
          {{ locale === 'es' ? 'Crear solicitud simulada' : 'Create synthetic lead' }}
        </button>
        <h3>{{ locale === 'es' ? 'Solicitudes accesibles' : 'Accessible requests' }}</h3>
        <ul>
          @for (item of leads; track item.id) {
            <li>
              <button type="button" (click)="readLead(item.id)">
                {{ item.id }} · {{ item.vesselId }} · {{ item.stage }}
              </button>
            </li>
          } @empty {
            <li>{{ locale === 'es' ? 'Sin solicitudes accesibles' : 'No accessible requests' }}</li>
          }
        </ul>
        @if (lead; as current) {
          <h3>{{ current.id }} · {{ current.vesselId }} · {{ current.stage }}</h3>
          <h4>
            {{
              locale === 'es'
                ? 'Disponibilidad comercial según MC-25'
                : 'Commercial readiness from MC-25'
            }}
          </h4>
          <ul>
            @for (item of current.readiness; track item.family) {
              <li>
                {{ item.family }} · {{ item.orderability }} ·
                {{ locale === 'es' ? 'Requisitos pendientes' : 'Missing prerequisites' }}:
                {{ item.missing.join(', ') || '—' }}
              </li>
            }
          </ul>
          @if (actor === 'admin' || actor === 'coordinator') {
            <label for="mc35-assignee">{{
              locale === 'es' ? 'Profesional ficticio asignado' : 'Assigned fictional professional'
            }}</label>
            <select
              id="mc35-assignee"
              [value]="assignee"
              (change)="assignee = $any($event.target).value"
            >
              <option value="SIM-INSTALLER">
                {{ locale === 'es' ? 'Instalador' : 'Installer' }}
              </option>
              <option value="SIM-INTEGRATOR">
                {{ locale === 'es' ? 'Integrador' : 'Integrator' }}
              </option>
              <option value="SIM-DISTRIBUTOR">
                {{ locale === 'es' ? 'Distribuidor' : 'Distributor' }}
              </option>
            </select>
            <button type="button" (click)="assign()">
              {{ locale === 'es' ? 'Asignar profesional' : 'Assign professional' }}
            </button>
          }
          <p>{{ locale === 'es' ? 'Asignado' : 'Assigned' }}: {{ current.assignee || '—' }}</p>
          <label for="mc35-bundle">{{
            locale === 'es' ? 'Configuración a revisar' : 'Configuration to assess'
          }}</label>
          <select id="mc35-bundle" [value]="bundle" (change)="bundle = $any($event.target).value">
            <option>START</option>
            <option>CRUISE</option>
            <option>SAIL</option>
            <option>PROTECT</option>
            <option>COMPLETE</option>
            <option>FLEET</option>
          </select>
          <details>
            <summary>
              {{
                locale === 'es'
                  ? 'Cuestionario de compatibilidad (contrato MC-24)'
                  : 'Compatibility questionnaire (MC-24 contract)'
              }}
            </summary>
            @for (question of applicableQuestions; track question.id) {
              <label [attr.for]="'mc35-' + question.id"
                >{{ question.id }} ·
                {{
                  locale === 'es' ? questionEs[question.id] || question.question : question.question
                }}</label
              ><input
                [id]="'mc35-' + question.id"
                [value]="answers[question.id] || ''"
                (input)="answers[question.id] = $any($event.target).value"
              />
            }
          </details>
          <label class="check"
            ><input
              type="checkbox"
              [checked]="unsupported"
              (change)="unsupported = $any($event.target).checked"
            />{{
              locale === 'es'
                ? 'Solicitar integración de gobierno (no admitida)'
                : 'Request steering integration (unsupported)'
            }}</label
          >
          <button type="button" (click)="assess()">
            {{ locale === 'es' ? 'Evaluar compatibilidad' : 'Assess compatibility' }}
          </button>
          @if (current.configuration; as config) {
            <p role="status">
              {{ locale === 'es' ? 'Resultado' : 'Outcome' }}: {{ config.outcome }}
            </p>
          }
          <label for="mc35-stage">{{
            locale === 'es' ? 'Estado solicitado' : 'Requested stage'
          }}</label>
          <select id="mc35-stage" [value]="stage" (change)="stage = $any($event.target).value">
            <option>ASSESSMENT_REQUESTED</option>
            <option>DRAFT</option>
            <option>REVIEW</option>
            <option>CONDITIONAL_APPROVAL</option>
            <option>INTAKE</option>
          </select>
          <button type="button" (click)="advance()">
            {{ locale === 'es' ? 'Solicitar transición' : 'Request transition' }}
          </button>
          <label for="mc35-units">{{
            locale === 'es' ? 'Unidades sintéticas por familia' : 'Synthetic units per family'
          }}</label>
          <input
            id="mc35-units"
            type="number"
            min="0"
            max="100000"
            [value]="units"
            (input)="units = +$any($event.target).value"
          />
          @for (family of current.families; track family) {
            <label [for]="'mc35-candidate-' + family"
              >{{ family }} —
              {{ locale === 'es' ? 'SKU candidato (interno)' : 'Candidate SKU (internal)' }}</label
            >
            <select
              [id]="'mc35-candidate-' + family"
              [value]="candidates[family] || ''"
              (change)="candidates[family] = $any($event.target).value"
            >
              <option value="">{{ locale === 'es' ? 'Solo familia' : 'Family only' }}</option>
              @for (
                candidate of candidateOptions(family, current.configuration?.bundleId);
                track candidate.skuCandidateId
              ) {
                <option [value]="candidate.skuCandidateId">{{ candidate.skuCandidateId }}</option>
              }
            </select>
          }
          <button type="button" (click)="revise()">
            {{ locale === 'es' ? 'Revisar borrador' : 'Revise draft' }}
          </button>
          <ul>
            @for (line of current.lines; track line.family; let i = $index) {
              <li>
                {{ line.family }} · {{ line.syntheticUnits }}
                {{ locale === 'es' ? 'unidades sintéticas' : 'synthetic units' }}
                {{ line.candidateId || '' }} · {{ current.lineGovernance[i].quoteState }} ·
                {{ current.lineGovernance[i].orderability }} ·
                {{ current.lineGovernance[i].compatibility }}
                <span>{{ current.lineGovernance[i].missing.join(', ') }}</span>
                <span>{{ current.lineGovernance[i].unresolved.join(', ') }}</span>
              </li>
            }
          </ul>
          <label for="mc35-note">{{ locale === 'es' ? 'Seguimiento' : 'Follow-up' }}</label>
          <input
            id="mc35-note"
            maxlength="500"
            [value]="note"
            (input)="note = $any($event.target).value"
          />
          <button type="button" (click)="activity()">
            {{ locale === 'es' ? 'Registrar actividad' : 'Record activity' }}
          </button>
          <h4>{{ locale === 'es' ? 'Historial' : 'History' }}</h4>
          <ol>
            @for (event of current.history; track $index) {
              <li>{{ event }}</li>
            }
          </ol>
        }
      }
    }
    <p role="status" aria-live="polite">{{ message }}</p>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      label:not(.check),
      textarea,
      input:not([type='checkbox']) {
        display: block;
      }
      label {
        margin-top: 0.75rem;
      }
      .check {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        margin: 0 1rem 0 0;
        gap: 0.4rem;
      }
      .check input {
        width: 1.25rem;
        height: 1.25rem;
        margin: 0;
      }
      input,
      select,
      textarea,
      button {
        font: inherit;
        max-width: 100%;
      }
      input:not([type='checkbox']),
      textarea {
        box-sizing: border-box;
        width: min(100%, 38rem);
        padding: 0.5rem;
      }
      button,
      select {
        min-height: 44px;
        min-width: 44px;
        padding: 0.5rem 0.8rem;
        margin: 0.25rem 0.25rem 0.25rem 0;
        background: white;
        color: #17365d;
        border: 1px solid #47718b;
        border-radius: 3px;
      }
      :focus-visible {
        outline: 3px solid #1776ad;
        outline-offset: 2px;
      }
      table {
        border-collapse: collapse;
        max-width: 100%;
      }
      th,
      td {
        text-align: left;
        padding: 0.5rem;
        border-bottom: 1px solid #b7cbd7;
        overflow-wrap: anywhere;
      }
      fieldset {
        margin: 1rem 0;
      }
      .notice {
        border-left: 4px solid #ad6810;
        background: #fff8e8;
        padding: 0.8rem;
      }
      @media (max-width: 480px) {
        table {
          font-size: 0.875rem;
          width: 100%;
        }
        th,
        td {
          padding: 0.25rem;
          overflow-wrap: normal;
        }
        td button {
          padding-inline: 0.5rem;
        }
      }
    `,
  ],
})
export class Mc35Workspace implements OnChanges {
  readonly questionEs = MC35_QUESTION_ES;
  @Input() locale: 'es' | 'en' = 'es';
  @Input() module: 'fleet' | 'professional' = 'fleet';
  @Input() active = false;
  @Input() session = '';
  @Input() vessel = '';
  @Output() readonly vesselChange = new EventEmitter<unknown | null>();
  @Output() readonly authenticated = new EventEmitter<boolean>();
  @Output() readonly contextChange = new EventEmitter<{ actor: string; orgId: string } | null>();
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private checkingContext = false;
  token = '';
  actor = 'admin';
  credential = '';
  orgId = 'SIM-ORG-A';
  organizations: string[] = [];
  vessels: Vessel[] = [];
  selectedVessel: {
    id: string;
    telemetry: {
      pilot?: { mode: string; reason: string } | null;
      alerts?: { id: string; mode: string; reason: string; acknowledged: boolean }[];
    } | null;
  } | null = null;
  subscription: Subscription | null = null;
  lead: Lead | null = null;
  leads: Lead[] = [];
  assignee = 'SIM-INSTALLER';
  leadVessel = '';
  filter = '';
  requirements = '';
  note = '';
  units = 1;
  candidates: Record<string, string> = {};
  bundle = 'START';
  stage = 'ASSESSMENT_REQUESTED';
  selectedFamilies: string[] = ['NAV'];
  answers: Record<string, string> = {};
  unsupported = false;
  busy = false;
  message = '';
  readonly families = [
    'NAV',
    'AIS',
    'WEATHER',
    'HUB',
    'SENSE',
    'DISPLAY',
    'WATCH',
    'PILOT',
    'FLEET',
  ];
  private sequence = 0;
  vesselStatus(status: string): string {
    return VESSEL_STATUS_LABELS[status]?.[this.locale] ?? status;
  }
  billingStatus(status: string): string {
    return BILLING_STATUS_LABELS[status]?.[this.locale] ?? status;
  }
  constructor() {
    afterNextRender(() => {
      const timer = setInterval(() => void this.checkContext(), 5000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    });
  }
  private async checkContext(): Promise<void> {
    if (!this.token || this.busy || this.checkingContext) return;
    const token = this.token;
    const orgId = this.orgId;
    this.checkingContext = true;
    try {
      const response = await fetch('/__preview/mc35', {
        method: 'POST',
        signal: AbortSignal.timeout(2500),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'organizations', token, orgId }),
      });
      const result = await response.json();
      if (this.destroyRef.destroyed || this.busy || token !== this.token || orgId !== this.orgId)
        return;
      if (result?.error === 'NOT_FOUND_OR_FORBIDDEN') {
        this.clearSession();
        this.vesselChange.emit(null);
      } else if (response.ok && Array.isArray(result?.organizations)) {
        this.contextChange.emit({ actor: this.actor, orgId });
      } else {
        this.contextChange.emit(null);
      }
    } catch {
      if (!this.destroyRef.destroyed && !this.busy && token === this.token && orgId === this.orgId)
        this.contextChange.emit(null);
    } finally {
      this.checkingContext = false;
      if (!this.destroyRef.destroyed) this.cdr.markForCheck();
    }
  }
  ngOnChanges(): void {
    if (!this.leadVessel) this.leadVessel = this.vessel;
    if (this.active && this.token) void this.refresh();
  }
  get applicableQuestions() {
    return CONFIGURATOR_QUESTIONS.filter((q) => !q.appliesTo || q.appliesTo.includes(this.bundle));
  }
  candidateOptions(family: string, bundleId?: string) {
    const bundle = BUNDLES.find((item) => item.bundleId === bundleId);
    return GOVERNANCE_SNAPSHOT.skuCandidates.filter(
      (candidate) =>
        candidate.familyId === family &&
        bundle?.lines.some((line) => line.editionId === candidate.editionId),
    );
  }
  date(value: number): string {
    return new Date(value).toISOString().slice(0, 10);
  }
  private nextId(): string {
    return `ui-${Date.now()}-${++this.sequence}`;
  }
  private async call(action: string, data: Record<string, unknown> = {}): Promise<any> {
    this.busy = true;
    this.message = '';
    const token = this.token;
    const orgId = this.orgId;
    try {
      const response = await fetch('/__preview/mc35', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, token: this.token, orgId: this.orgId, ...data }),
      });
      const result = await response.json();
      if (
        !response.ok ||
        result?.error ||
        (result?.status && result.status !== 'OK') ||
        (typeof result === 'string' && result !== 'OK')
      ) {
        if (
          action === 'organizations' &&
          result?.error === 'NOT_FOUND_OR_FORBIDDEN' &&
          token === this.token &&
          orgId === this.orgId
        ) {
          this.clearSession();
          this.vesselChange.emit(null);
        }
        this.message = `${this.locale === 'es' ? 'Operación rechazada' : 'Operation rejected'}: ${result?.error || result?.status || result}`;
        return null;
      }
      return result;
    } catch {
      this.message =
        this.locale === 'es'
          ? 'Servicio de demostración no disponible.'
          : 'Demo service unavailable.';
      return null;
    } finally {
      this.busy = false;
      this.cdr.markForCheck();
    }
  }
  async start(): Promise<void> {
    const actor = this.actor;
    const result = await this.call('start', {
      session: this.session,
      actor,
      credential: this.credential,
    });
    if (result?.token) {
      this.credential = '';
      this.token = result.token;
      this.authenticated.emit(true);
      this.actor = actor;
      this.contextChange.emit({ actor, orgId: this.orgId });
      this.vesselChange.emit(result.snapshot);
      await this.refresh();
    }
  }
  async logout(): Promise<void> {
    const result = await this.call('logout');
    if (result?.loggedOut) {
      this.clearSession();
      this.vesselChange.emit(result.snapshot ?? null);
    }
  }
  private clearSession(): void {
    this.token = '';
    this.authenticated.emit(false);
    this.contextChange.emit(null);
    this.orgId = 'SIM-ORG-A';
    this.organizations = [];
    this.vessels = [];
    this.subscription = null;
    this.lead = null;
    this.leads = [];
    this.selectedVessel = null;
  }
  async refresh(): Promise<void> {
    const orgs = await this.call('organizations');
    if (!orgs) return;
    const vessels = await this.call('vessels');
    const billing = await this.call('billing');
    const leads = await this.call('lead-list');
    this.organizations = orgs?.organizations ?? [];
    this.vessels = vessels?.vessels ?? [];
    this.subscription = billing?.subscription ?? null;
    this.leads = leads?.leads ?? [];
    if (!this.vessels.some((v) => v.id === this.leadVessel))
      this.leadVessel = this.vessels[0]?.id ?? '';
    this.cdr.markForCheck();
  }
  async switchOrg(target: string): Promise<void> {
    const result = await this.call('switch', { target });
    if (result?.token) {
      this.token = result.token;
      this.orgId = target;
      this.contextChange.emit({ actor: this.actor, orgId: this.orgId });
      this.lead = null;
      this.selectedVessel = null;
      this.vesselChange.emit(null);
      await this.refresh();
    }
  }
  async selectVessel(vesselId: string): Promise<void> {
    if (vesselId === this.vessel && /^[a-f0-9]{64}$/.test(this.session)) {
      const detail = await this.call('vessel', { vesselId });
      this.selectedVessel = detail?.vessel ?? null;
      this.leadVessel = vesselId;
      return;
    }
    const result = await this.call('select-vessel', { vesselId });
    if (result?.snapshot) {
      const detail = await this.call('vessel', { vesselId });
      this.selectedVessel = detail?.vessel ?? null;
      this.leadVessel = vesselId;
      this.vesselChange.emit(result.snapshot);
      await this.refresh();
    }
  }
  async billingEvent(type: string): Promise<void> {
    if (!this.subscription) return;
    const result = await this.call('billing-event', {
      event: {
        eventId: this.nextId(),
        type,
        version: this.subscription.version,
        plan: this.subscription.plan === 'SIM-DEMO' ? 'SIM-EXTENDED' : 'SIM-DEMO',
      },
    });
    if (result?.subscription) this.subscription = result.subscription;
  }
  toggleFamily(family: string, selected: boolean): void {
    this.selectedFamilies = selected
      ? [...this.selectedFamilies, family]
      : this.selectedFamilies.filter((f) => f !== family);
  }
  async createLead(): Promise<void> {
    const result = await this.call('lead-create', {
      vesselId: this.leadVessel,
      requirements: this.requirements,
      families: this.selectedFamilies,
      operation: this.nextId(),
    });
    if (result?.id) {
      await this.readLead(result.id);
      await this.refreshLeads();
    }
  }
  async readLead(id: string): Promise<void> {
    const result = await this.call('lead-read', { id });
    if (result?.id) this.lead = result;
  }
  private async refreshLeads(): Promise<void> {
    const result = await this.call('lead-list');
    this.leads = result?.leads ?? [];
  }
  private async editLead(action: string, data: Record<string, unknown>): Promise<void> {
    if (!this.lead) return;
    const id = this.lead.id;
    const result = await this.call(action, { id, operation: this.nextId(), ...data });
    if (result === 'OK') {
      await this.readLead(id);
      await this.refreshLeads();
    }
  }
  assign(): Promise<void> {
    return this.editLead('lead-assign', { assignee: this.assignee });
  }
  assess(): Promise<void> {
    return this.editLead('lead-assess', {
      bundleId: this.bundle,
      answers: this.answers,
      capabilities: this.unsupported ? ['steering-integration'] : [],
    });
  }
  advance(): Promise<void> {
    return this.editLead('lead-advance', { stage: this.stage });
  }
  revise(): Promise<void> {
    return this.editLead('lead-revise', {
      lines: this.lead?.families.map((family) => ({
        family,
        syntheticUnits: this.units,
        ...(this.candidates[family] ? { candidateId: this.candidates[family] } : {}),
      })),
    });
  }
  activity(): Promise<void> {
    return this.editLead('lead-activity', { note: this.note });
  }
}
