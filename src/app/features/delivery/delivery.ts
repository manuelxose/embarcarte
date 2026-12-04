import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { IMAGES } from '../../core/images';
import { SeoService, breadcrumb, pageSeo } from '../../core/seo.service';
import { localized } from '../../shared/models/localized';
import { DELIVERY_PAGE } from './content/delivery.content';

@Component({
  selector: 'app-delivery',
  styleUrl: './delivery.css',
  imports: [RouterLink],
  template: `
    <section class="hero hero-inner">
      <img class="hero-image" [src]="images.transfers" [alt]="c().imageAlt" width="1600" height="1000" fetchpriority="high" decoding="async" />
      <div class="hero-shade"></div>
      <div class="hero-content wrap">
        <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
          <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('nav.delivery') }}</span>
        </nav>
        <p class="eyebrow">{{ c().eyebrow }}</p>
        <h1 class="display h-xl">{{ c().heading[0] }} <em>{{ c().headingEm }}</em></h1>
        <p class="hero-copy">{{ c().copy }}</p>
        <div class="hero-actions">
          <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'traslados' }">{{ c().cta }} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="how-title">
      <div class="wrap">
        <div class="section-heading center">
          <div>
            <h2 id="how-title" class="display h-lg">{{ c().howEyebrow }}</h2>
          </div>
        </div>
        <ol class="route" [style.--n]="c().steps.length">
          @for (step of c().steps; track step) {
            <li>{{ step }}</li>
          }
        </ol>
      </div>
    </section>

    <section class="photo-panel" aria-labelledby="includes-title">
      <img [src]="images.sea" alt="" width="1600" height="1000" loading="lazy" decoding="async" />
      <div class="wrap">
        <div class="photo-panel-card">
          <p class="eyebrow">{{ c().includesEyebrow }}</p>
          <h2 id="includes-title" class="display h-lg">{{ c().includesHeading }}</h2>
          <ul class="checklist two-col">
            @for (item of c().includes; track item) {
              <li>{{ item }}</li>
            }
          </ul>
        </div>
      </div>
    </section>

    <section class="section-pad">
      <div class="wrap">
        <div class="cta-band">
          <div>
            <p class="eyebrow">{{ c().quoteEyebrow }}</p>
            <h2>{{ c().quoteHeading[0] }} {{ c().quoteHeadingEm }}</h2>
            <p>{{ c().quoteText }}</p>
          </div>
          <div class="hero-actions">
            <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'traslados' }">{{ c().quoteCta }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Delivery {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly images = IMAGES;
  protected readonly c = computed(() => localized(DELIVERY_PAGE, this.locale.locale()));

  constructor() {
    const seo = inject(SeoService);
    effect(() =>
      seo.set(
        pageSeo('delivery', this.locale.locale(), {
          title: this.c().seo.title,
          description: this.c().seo.description,
          jsonLd: [
            breadcrumb([{ name: this.i18n.t('nav.delivery'), path: this.locale.url('delivery') }], this.locale.locale()),
            {
              '@type': 'Service',
              serviceType: 'Traslado de embarcaciones',
              provider: { '@type': 'Organization', name: 'Embarcarte', url: 'https://embarcarte.com' },
            },
          ],
        }),
      ),
    );
  }
}
