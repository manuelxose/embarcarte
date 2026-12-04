import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { IMAGES } from '../../core/images';
import { SeoService, breadcrumb, pageSeo } from '../../core/seo.service';
import { localized } from '../../shared/models/localized';
import { Icon } from '../../shared/ui/icon';
import { EXPERIENCES_PAGE } from './content/experiences.content';

@Component({
  selector: 'app-experiences',
  styleUrl: './experiences.css',
  imports: [RouterLink, Icon],
  template: `
    <section class="hero hero-inner">
      <img class="hero-image" [src]="images.experiences" [alt]="c().imageAlt" width="1600" height="1000" fetchpriority="high" decoding="async" />
      <div class="hero-shade"></div>
      <div class="hero-content wrap">
        <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
          <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('nav.experiences') }}</span>
        </nav>
        <p class="eyebrow">{{ c().eyebrow }}</p>
        <h1 class="display h-xl">{{ c().heading[0] }} <em>{{ c().headingEm }}</em></h1>
        <p class="hero-copy">{{ c().copy }}</p>
        <div class="hero-actions">
          <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'experiencias' }">{{ c().cta }} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="list-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ c().listEyebrow }}</p>
            <h2 id="list-title" class="display h-lg">{{ c().listHeading[0] }} <em>{{ c().listHeadingEm }}</em></h2>
          </div>
          <p class="heading-note">{{ c().listNote }}</p>
        </div>
        <div class="zigzag">
          @for (item of c().items; track item.title; let i = $index) {
            <article class="zigzag-row">
              <img [src]="images[item.image]" alt="" width="1200" height="800" loading="lazy" decoding="async" />
              <div class="zigzag-body">
                <span class="bento-num" aria-hidden="true">{{ (i + 1).toString().padStart(2, '0') }}</span>
                <h3 class="display h-md">{{ item.title }}</h3>
                <p>{{ item.text }}</p>
                <a class="text-link" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'experiencias' }">{{ c().enquiryCta }} <span aria-hidden="true">→</span></a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section-pad band-navy" aria-labelledby="highlights-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ c().highlightsEyebrow }}</p>
            <h2 id="highlights-title" class="display h-lg">{{ c().highlightsHeading }}</h2>
          </div>
        </div>
        <ul class="pill-list">
          @for (item of c().highlights; track item) {
            <li><app-icon name="check" />{{ item }}</li>
          }
        </ul>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="book-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <h2 id="book-title" class="display h-lg">{{ c().bookEyebrow }}</h2>
          </div>
        </div>
        <ol class="num-list">
          @for (step of c().steps; track step) {
            <li>{{ step }}</li>
          }
        </ol>
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0">
      <div class="wrap">
        <div class="cta-band">
          <div>
            <h2>{{ c().ctaHeading }}</h2>
            <p>{{ c().ctaText }}</p>
          </div>
          <div class="hero-actions">
            <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'experiencias' }">{{ c().enquiryCta }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Experiences {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly images = IMAGES;
  protected readonly c = computed(() => localized(EXPERIENCES_PAGE, this.locale.locale()));

  constructor() {
    const seo = inject(SeoService);
    effect(() =>
      seo.set(
        pageSeo('experiences', this.locale.locale(), {
          title: this.c().seo.title,
          description: this.c().seo.description,
          jsonLd: [breadcrumb([{ name: this.i18n.t('nav.experiences'), path: this.locale.url('experiences') }], this.locale.locale())],
        }),
      ),
    );
  }
}
