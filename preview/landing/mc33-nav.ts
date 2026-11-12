import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavWaypoint, readRoute, validWaypoint } from './mc33-nav-model';

export interface NavPosition {
  lat: number;
  lon: number;
  heading: number | null;
  speed: number | null;
  timestamp: string;
  source: string;
}

export interface NavTarget {
  id: string;
  lat: number;
  lon: number;
  status: string;
}

@Component({
  selector: 'mc33-nav',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="nav" aria-labelledby="nav-heading">
      <header class="title">
        <div>
          <p class="eyebrow">MAREA / NAV · DEMO</p>
          <h2 id="nav-heading">{{ es ? 'Navegación' : 'Navigation' }}</h2>
        </div>
        <strong class="state" role="status">{{ statusLabel }}</strong>
      </header>
      <p>
        {{
          es
            ? 'Datos simulados. Esquema ilustrativo; no es una carta náutica ni sirve para navegar.'
            : 'Simulated data. Illustrative diagram; not a nautical chart and not for navigation.'
        }}
      </p>
      <div class="instruments" [attr.aria-label]="es ? 'Datos de navegación' : 'Navigation data'">
        <div>
          <span>{{ es ? 'Posición' : 'Position' }}</span
          ><strong>{{
            position && status === 'CURRENT'
              ? (position.lat | number: '1.4-4') + '°, ' + (position.lon | number: '1.4-4') + '°'
              : es
                ? 'No disponible'
                : 'Unavailable'
          }}</strong>
        </div>
        <div>
          <span>{{ es ? 'Rumbo' : 'Heading' }}</span
          ><strong>{{
            position && status === 'CURRENT' && position.heading !== null
              ? (position.heading | number: '1.0-1') + '°'
              : '—'
          }}</strong>
        </div>
        <div>
          <span>{{ es ? 'Velocidad' : 'Speed' }}</span
          ><strong>{{
            position && status === 'CURRENT' && position.speed !== null
              ? (position.speed | number: '1.0-1') + ' kn'
              : '—'
          }}</strong>
        </div>
      </div>
      <p class="meta" *ngIf="position">
        {{ es ? 'Fuente' : 'Source' }}: {{ position.source }} ·
        {{ es ? 'Observación' : 'Observed' }}: {{ position.timestamp }} ·
        {{
          offline
            ? es
              ? 'sin conexión / caché'
              : 'offline / cached'
            : es
              ? 'simulación'
              : 'simulation'
        }}
      </p>
      <div class="workspace">
        <figure class="map">
          <svg
            viewBox="0 0 600 360"
            role="img"
            [attr.aria-label]="
              es
                ? 'Esquema de ruta y objetivos AIS simulados'
                : 'Schematic route and simulated AIS targets'
            "
          >
            <rect width="600" height="360" fill="#eaf7ff" />
            <path
              d="M0 90H600 M0 180H600 M0 270H600 M150 0V360 M300 0V360 M450 0V360"
              stroke="#b7d5e3"
              stroke-width="1"
            />
            <polyline
              *ngIf="waypoints.length > 1"
              [attr.points]="routePoints"
              fill="none"
              stroke="#17365d"
              stroke-width="3"
              stroke-dasharray="7 5"
            />
            <g *ngFor="let waypoint of waypoints; let i = index">
              <circle
                [attr.cx]="x(waypoint.lon)"
                [attr.cy]="y(waypoint.lat)"
                r="6"
                fill="#17365d"
              />
              <text
                [attr.x]="x(waypoint.lon) + 9"
                [attr.y]="y(waypoint.lat) - 8"
                fill="#17365d"
                font-size="14"
              >
                {{ i + 1 }}
              </text>
            </g>
            <g *ngFor="let target of targets">
              <path
                [attr.transform]="'translate(' + x(target.lon) + ' ' + y(target.lat) + ')'"
                d="M0 -8L7 7H-7Z"
                fill="#ac6817"
              />
              <title>{{ target.id }} · {{ target.status }}</title>
            </g>
            <circle
              *ngIf="position && status === 'CURRENT'"
              [attr.cx]="x(position.lon)"
              [attr.cy]="y(position.lat)"
              r="9"
              fill="#08775f"
              stroke="white"
              stroke-width="3"
            >
              <title>{{ es ? 'Embarcación simulada' : 'Simulated vessel' }}</title>
            </circle>
          </svg>
          <figcaption>
            {{
              es
                ? 'Esquema DEMO · círculo: embarcación · triángulo: AIS · puntos: ruta'
                : 'DEMO schematic · circle: vessel · triangle: AIS · points: route'
            }}
          </figcaption>
        </figure>
        <div class="route">
          <h3>{{ es ? 'Ruta y puntos' : 'Route and waypoints' }}</h3>
          <p *ngIf="waypoints.length === 0">
            {{ es ? 'Añade puntos para crear una ruta.' : 'Add waypoints to create a route.' }}
          </p>
          <ol *ngIf="waypoints.length">
            <li *ngFor="let waypoint of waypoints; let i = index">
              <span
                ><strong>{{ waypoint.name }}</strong
                ><small>{{ waypoint.lat }}, {{ waypoint.lon }}</small></span
              ><button type="button" (click)="edit(i)">
                {{ es ? 'Editar' : 'Edit'
                }}<span class="sr-only"> {{ waypoint.name }}</span></button
              ><button type="button" (click)="remove(i)">
                {{ es ? 'Eliminar' : 'Remove' }}<span class="sr-only"> {{ waypoint.name }}</span>
              </button>
            </li>
          </ol>
          <form (ngSubmit)="saveWaypoint()" novalidate>
            <h4>
              {{
                editing === null
                  ? es
                    ? 'Añadir punto'
                    : 'Add waypoint'
                  : es
                    ? 'Editar punto'
                    : 'Edit waypoint'
              }}
            </h4>
            <label
              >{{ es ? 'Nombre' : 'Name'
              }}<input name="waypoint-name" maxlength="60" [(ngModel)]="name" required
            /></label>
            <div class="coords">
              <label
                >{{ es ? 'Latitud' : 'Latitude'
                }}<input
                  name="waypoint-lat"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  [(ngModel)]="lat"
                  required /></label
              ><label
                >{{ es ? 'Longitud' : 'Longitude'
                }}<input
                  name="waypoint-lon"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  [(ngModel)]="lon"
                  required
              /></label>
            </div>
            <p class="error" role="alert" *ngIf="error">{{ error }}</p>
            <div class="actions">
              <button type="submit">
                {{
                  editing === null
                    ? es
                      ? 'Añadir a la ruta'
                      : 'Add to route'
                    : es
                      ? 'Guardar punto'
                      : 'Save waypoint'
                }}</button
              ><button *ngIf="editing !== null" type="button" (click)="cancel()">
                {{ es ? 'Cancelar' : 'Cancel' }}</button
              ><button type="button" (click)="saveRoute()">
                {{ es ? 'Guardar ruta' : 'Save route' }}
              </button>
            </div>
            <p role="status" *ngIf="message">{{ message }}</p>
          </form>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        color: var(--ink, #17365d);
      }
      .nav {
        padding: clamp(1rem, 3vw, 2rem);
        background: var(--paper, #fff);
      }
      .title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        flex-wrap: wrap;
      }
      .title h2 {
        margin: 0.2rem 0;
      }
      .eyebrow {
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.08em;
      }
      .state {
        border: 1px solid currentColor;
        padding: 0.4rem 0.65rem;
      }
      .instruments {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
        gap: 1px;
        background: var(--line, #c8d8e0);
        border: 1px solid var(--line, #c8d8e0);
      }
      .instruments div {
        background: #f2f9fd;
        padding: 0.8rem;
        display: grid;
        gap: 0.3rem;
      }
      .instruments span,
      .meta,
      figcaption,
      small {
        font-size: 0.85rem;
      }
      .workspace {
        display: grid;
        grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
        gap: 1.5rem;
        margin-top: 1.5rem;
      }
      .map {
        margin: 0;
      }
      .map svg {
        display: block;
        width: 100%;
        height: auto;
        border: 1px solid #9dbbc9;
      }
      .map figcaption {
        margin-top: 0.5rem;
      }
      .route ol {
        padding-left: 1.3rem;
      }
      .route li {
        margin: 0.7rem 0;
      }
      .route li span:first-child {
        display: inline-grid;
        margin-right: 0.4rem;
      }
      .route small {
        display: block;
      }
      .route button {
        margin: 0.2rem;
        padding: 0.55rem 0.7rem;
        border: 1px solid #17365d;
        background: #fff;
        color: #17365d;
        cursor: pointer;
        font: inherit;
      }
      .route button[type='submit'] {
        background: #17365d;
        color: white;
      }
      label {
        display: grid;
        gap: 0.3rem;
        margin: 0.6rem 0;
        font-weight: 600;
      }
      .coords {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.7rem;
      }
      input {
        width: 100%;
        box-sizing: border-box;
        padding: 0.65rem;
        border: 1px solid #607d8b;
        font: inherit;
      }
      .error {
        color: #a31a1a;
      }
      .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
      :focus-visible {
        outline: 3px solid #1776ad;
        outline-offset: 2px;
      }
      @media (max-width: 760px) {
        .workspace {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class Mc33Nav implements OnChanges {
  @Input() locale: 'es' | 'en' = 'es';
  @Input() vesselId = 'demo-vessel';
  @Input() position: NavPosition | null = null;
  @Input() status: 'CURRENT' | 'STALE' | 'UNAVAILABLE' = 'UNAVAILABLE';
  @Input() targets: NavTarget[] = [];
  @Input() offline = false;
  waypoints: NavWaypoint[] = [];
  name = '';
  lat: number | null = null;
  lon: number | null = null;
  editing: number | null = null;
  error = '';
  message = '';
  private ready = false;

  constructor(private readonly changeDetector: ChangeDetectorRef) {
    afterNextRender(() => {
      this.ready = true;
      this.loadRoute();
      this.changeDetector.markForCheck();
    });
  }

  ngOnChanges(): void {
    if (this.ready) this.loadRouteForVessel();
  }
  private loadedVessel = '';
  private loadRouteForVessel(): void {
    if (this.loadedVessel !== this.vesselId) this.loadRoute();
  }
  private loadRoute(): void {
    this.loadedVessel = this.vesselId;
    try {
      this.waypoints = readRoute(localStorage.getItem(this.storageKey));
    } catch {
      this.waypoints = [];
    }
    this.cancel();
  }
  private get storageKey(): string {
    return `mc33-route:${this.vesselId}`;
  }
  get es(): boolean {
    return this.locale === 'es';
  }
  get statusLabel(): string {
    return this.status === 'CURRENT'
      ? this.es
        ? 'Actual · simulación'
        : 'Current · simulation'
      : this.status === 'STALE'
        ? this.es
          ? 'Posición caducada'
          : 'Position stale'
        : this.es
          ? 'Posición no disponible'
          : 'Position unavailable';
  }
  get routePoints(): string {
    return this.waypoints.map((point) => `${this.x(point.lon)},${this.y(point.lat)}`).join(' ');
  }
  x(lon: number): number {
    const values = [
      -8.82,
      -8.62,
      ...this.waypoints.map((p) => p.lon),
      ...this.targets.map((p) => p.lon),
    ];
    if (this.position && this.status === 'CURRENT') values.push(this.position.lon);
    const min = Math.min(...values),
      max = Math.max(...values);
    return 24 + (552 * (lon - min)) / (max - min);
  }
  y(lat: number): number {
    const values = [
      42.14,
      42.34,
      ...this.waypoints.map((p) => p.lat),
      ...this.targets.map((p) => p.lat),
    ];
    if (this.position && this.status === 'CURRENT') values.push(this.position.lat);
    const min = Math.min(...values),
      max = Math.max(...values);
    return 336 - (312 * (lat - min)) / (max - min);
  }
  saveWaypoint(): void {
    const waypoint = { name: this.name.trim(), lat: this.lat, lon: this.lon };
    if (!validWaypoint(waypoint) || (this.editing === null && this.waypoints.length >= 100)) {
      this.error = this.es
        ? 'Introduce un nombre y coordenadas válidas (latitud −90 a 90, longitud −180 a 180).'
        : 'Enter a name and valid coordinates (latitude −90 to 90, longitude −180 to 180).';
      return;
    }
    if (this.editing === null) this.waypoints = [...this.waypoints, waypoint];
    else
      this.waypoints = this.waypoints.map((item, index) =>
        index === this.editing ? waypoint : item,
      );
    this.cancel();
    this.message = this.es
      ? 'Punto actualizado. Guarda la ruta para conservarla.'
      : 'Waypoint updated. Save the route to keep it.';
  }
  edit(index: number): void {
    const point = this.waypoints[index];
    this.editing = index;
    this.name = point.name;
    this.lat = point.lat;
    this.lon = point.lon;
    this.error = '';
    this.message = '';
  }
  remove(index: number): void {
    this.waypoints = this.waypoints.filter((_, i) => i !== index);
    this.cancel();
    this.message = this.es
      ? 'Punto eliminado. Guarda la ruta para conservarla.'
      : 'Waypoint removed. Save the route to keep it.';
  }
  cancel(): void {
    this.editing = null;
    this.name = '';
    this.lat = null;
    this.lon = null;
    this.error = '';
    this.message = '';
  }
  saveRoute(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.waypoints));
      this.message = this.es ? 'Ruta guardada en este navegador.' : 'Route saved in this browser.';
    } catch {
      this.message = this.es
        ? 'No se pudo guardar la ruta en este navegador.'
        : 'Could not save the route in this browser.';
    }
  }
}
