import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { SeoService, breadcrumb, pageSeo } from '../../core/seo.service';
import { IMAGES } from '../../core/images';
import { localized } from '../../shared/models/localized';
import { Icon } from '../../shared/ui/icon';
import { SERVICES, SERVICES_PAGE } from './content/services.content';

@Component({
  selector: 'app-services',
  styleUrl: './services.css',
  imports: [RouterLink, Icon],
  template: `
    <section class="page-hero">
      <div class="wrap page-hero-grid">
        <div>
          <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
            <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('nav.services') }}</span>
          </nav>
          <p class="eyebrow">{{ c().eyebrow }}</p>
          <h1 class="display h-xl">{{ c().heading[0] }} <em>{{ c().headingEm }}</em></h1>
          <p class="lead">{{ c().lead }}</p>
          <div class="hero-actions">
            <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().cta }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
        <div class="page-hero-media">
          <img [src]="images.services" [alt]="c().imageAlt" width="1200" height="960" fetchpriority="high" decoding="async" />
        </div>
      </div>
    </section>

    <section class="section-pad">
      <div class="wrap bento">
        @for (service of services(); track service.title; let i = $index) {
          <article class="bento-tile" [class.bento-feature]="i === 0">
            @if (i === 0) {
              <img [src]="images.shore" alt="" width="1400" height="1000" loading="lazy" decoding="async" />
            }
            <span class="bento-num" aria-hidden="true">{{ (i + 1).toString().padStart(2, '0') }}</span>
            <span class="card-icon"><app-icon [name]="service.icon" /></span>
            <h3>{{ service.title }}</h3>
            <p>{{ service.text }}</p>
          </article>
        }
      </div>
    </section>

    <section class="section-pad bg-sky" aria-labelledby="process-title">
      <div class="wrap split-sticky">
        <div class="sticky-head">
          <p class="eyebrow">{{ i18n.t('nav.services') }}</p>
          <h2 id="process-title" class="display h-lg">{{ c().processEyebrow }}</h2>
          <img [src]="images.sea" alt="" width="1200" height="900" loading="lazy" decoding="async" />
        </div>
        <ol class="timeline">
          @for (step of c().steps; track step) {
            <li>{{ step }}</li>
          }
        </ol>
      </div>
    </section>

    <section class="section-pad">
      <div class="wrap">
        <div class="cta-band">
          <div>
            <h2>{{ c().ctaHeading }}</h2>
            <p>{{ c().ctaText }}</p>
          </div>
          <div class="hero-actions">
            <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().cta }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Services {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly images = IMAGES;
  protected readonly c = computed(() => localized(SERVICES_PAGE, this.locale.locale()));
  protected readonly services = computed(() => localized(SERVICES, this.locale.locale()));

  constructor() {
    const seo = inject(SeoService);
    effect(() =>
      seo.set(
        pageSeo('services', this.locale.locale(), {
          title: this.c().seo.title,
          description: this.c().seo.description,
          jsonLd: [breadcrumb([{ name: this.i18n.t('nav.services'), path: this.locale.url('services') }], this.locale.locale())],
        }),
      ),
    );
  }
}
