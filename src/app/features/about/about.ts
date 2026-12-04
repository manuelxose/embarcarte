import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { SeoService, breadcrumb, pageSeo } from '../../core/seo.service';
import { IMAGES } from '../../core/images';
import { localized } from '../../shared/models/localized';
import { Icon } from '../../shared/ui/icon';
import { ABOUT_PAGE } from './content/about.content';

@Component({
  selector: 'app-about',
  styleUrl: './about.css',
  imports: [RouterLink, Icon],
  template: `
    <section class="page-hero editorial">
      <div class="wrap-narrow">
        <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
          <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('nav.about') }}</span>
        </nav>
        <p class="eyebrow">{{ c().eyebrow }}</p>
        <h1 class="display h-xl">{{ c().heading[0] }} <em>{{ c().headingEm }}</em></h1>
        <p class="lead">{{ c().lead }}</p>
      </div>
    </section>
    <div class="wrap panorama">
      <img [src]="images.coast" alt="" width="1400" height="560" fetchpriority="high" decoding="async" />
    </div>

    <section class="section-pad" aria-labelledby="work-title">
      <div class="wrap">
        <h2 id="work-title" class="display h-lg values-title">{{ c().workEyebrow }}</h2>
        <ol class="values">
          @for (section of c().sections; track section.heading; let i = $index) {
            <li>
              <span class="values-num" aria-hidden="true">{{ (i + 1).toString().padStart(2, '0') }}</span>
              <span class="card-icon"><app-icon [name]="section.icon" /></span>
              <h3>{{ section.heading }}</h3>
              <p>{{ section.text }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section class="manifesto section-pad">
      <div class="manifesto-bg" [style.background-image]="'url(' + images.manifesto + ')'"></div>
      <div class="wrap manifesto-inner">
        <p class="eyebrow">{{ c().manifestoEyebrow }}</p>
        <h2 class="display">
          @for (line of c().manifestoHeading; track line) {
            {{ line }}
          }<em>{{ c().manifestoHeadingEm }}</em>
        </h2>
        <p>{{ c().manifestoText }}</p>
        <a class="button button-dark" [routerLink]="locale.url('contact')">{{ c().manifestoCta }} <span aria-hidden="true">→</span></a>
      </div>
    </section>
  `,
})
export class About {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly images = IMAGES;
  protected readonly c = computed(() => localized(ABOUT_PAGE, this.locale.locale()));

  constructor() {
    const seo = inject(SeoService);
    effect(() =>
      seo.set(
        pageSeo('about', this.locale.locale(), {
          title: this.c().seo.title,
          description: this.c().seo.description,
          jsonLd: [breadcrumb([{ name: this.i18n.t('nav.about'), path: this.locale.url('about') }], this.locale.locale())],
        }),
      ),
    );
  }
}
