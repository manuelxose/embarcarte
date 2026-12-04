import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../../core/i18n/locale.service';
import { localized } from '../models/localized';
import type { LocalizedContent } from '../models/localized';

interface DiagramNode {
  readonly title: string;
  readonly tags: readonly string[];
  readonly note: string;
  readonly native?: boolean;
}

interface DiagramContent {
  readonly label: string;
  readonly inputs: readonly DiagramNode[];
  readonly hub: { readonly name: string; readonly text: string };
  readonly outputs: readonly DiagramNode[];
}

/** What the Core does for the owner: instruments in, information on every screen out. */
const CONTENT: LocalizedContent<DiagramContent> = {
  es: {
    label: 'Cómo funciona Embarcarte Core: tus instrumentos y los instrumentos Embarcarte envían sus datos al Core, que los muestra en tus dispositivos.',
    inputs: [
      { title: 'Tus instrumentos actuales', tags: ['Viento', 'Profundidad', 'Velocidad', 'GPS', 'AIS'], note: 'Aprovechamos lo que ya funciona a bordo.' },
      { title: 'Instrumentos Embarcarte', tags: ['Wind', 'Speed', 'Depth'], note: 'Se añaden cuando quieras, sin cambiar de sistema.', native: true },
    ],
    hub: { name: 'Embarcarte Core', text: 'Reúne y comprueba tus datos. Sin internet.' },
    outputs: [
      { title: 'Tus pantallas', tags: ['Móvil', 'Tablet', 'Ordenador'], note: 'Desde el navegador, sin apps ni pantallas propietarias.' },
      { title: 'Tu configuración', tags: ['Fuentes preferidas', 'Avisos'], note: 'Eliges qué instrumento manda y sabes si alguno falla.' },
    ],
  },
  en: {
    label: 'How Embarcarte Core works: your instruments and Embarcarte instruments send their data to the Core, which shows it on your devices.',
    inputs: [
      { title: 'Your current instruments', tags: ['Wind', 'Depth', 'Speed', 'GPS', 'AIS'], note: 'We make use of what already works on board.' },
      { title: 'Embarcarte instruments', tags: ['Wind', 'Speed', 'Depth'], note: 'Added whenever you like, without changing systems.', native: true },
    ],
    hub: { name: 'Embarcarte Core', text: 'Gathers and checks your data. No internet needed.' },
    outputs: [
      { title: 'Your screens', tags: ['Phone', 'Tablet', 'Computer'], note: 'In the browser, with no apps or proprietary displays.' },
      { title: 'Your settings', tags: ['Preferred sources', 'Alerts'], note: 'Choose which instrument leads and know if one fails.' },
    ],
  },
};

@Component({
  selector: 'app-core-diagram',
  template: `
    <figure class="core-diagram" role="group" [attr.aria-label]="c().label">
      <div class="core-col in">
        @for (node of c().inputs; track node.title) {
          <div class="core-node" [class.native]="node.native">
            <strong>{{ node.title }}</strong>
            <ul>@for (tag of node.tags; track tag) {<li>{{ tag }}</li>}</ul>
            <small>{{ node.note }}</small>
          </div>
        }
      </div>
      <div class="core-hub">
        <span class="core-led" aria-hidden="true"></span>
        <b>{{ c().hub.name }}</b>
        <span>{{ c().hub.text }}</span>
      </div>
      <div class="core-col out">
        @for (node of c().outputs; track node.title) {
          <div class="core-node">
            <strong>{{ node.title }}</strong>
            <ul>@for (tag of node.tags; track tag) {<li>{{ tag }}</li>}</ul>
            <small>{{ node.note }}</small>
          </div>
        }
      </div>
    </figure>
  `,
  styles: [':host { display: block; } figure { margin: 0; }'],
})
export class CoreDiagram {
  private readonly locale = inject(LocaleService);
  protected readonly c = computed(() => localized(CONTENT, this.locale.locale()));
}
