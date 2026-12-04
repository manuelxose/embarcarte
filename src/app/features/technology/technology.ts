import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { IMAGES } from '../../core/images';
import { SeoService, breadcrumb, faqPage, pageSeo } from '../../core/seo.service';
import { absoluteUrl } from '../../core/site.config';
import { localized } from '../../shared/models/localized';
import { CoreDiagram } from '../../shared/ui/core-diagram';
import { Icon, IconName } from '../../shared/ui/icon';
import { TECHNOLOGY_PAGE } from './content/technology-page.content';
import { TECHNOLOGY } from './models/technology';
import type { TechnologyProduct, TechnologySlug } from './models/technology';

const PRODUCT_ICONS: Record<TechnologySlug, IconName> = { 'embarcarte-core': 'devices', navegador: 'compass', 'piloto-automatico': 'sail' };

@Component({
  selector: 'app-technology',
  styleUrl: './technology.css',
  imports: [RouterLink, CoreDiagram, Icon],
  template: `
    <section class="page-hero">
      <div class="wrap page-hero-grid">
        <div>
          <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
            <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('nav.technology') }}</span>
          </nav>
          <p class="eyebrow">{{ c().eyebrow }}</p>
          <h1 class="display h-xl">{{ c().heading[0] }} <em>{{ c().heading[1] }}</em></h1>
          <p class="lead">{{ c().lead }}</p>
          <div class="hero-actions">
            <a class="button button-dark" [routerLink]="locale.url('technologyDetail', { slug: 'embarcarte-core' })">{{ c().coreCta }} <span aria-hidden="true">→</span></a>
            <a class="button button-outline" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().demoCta }}</a>
          </div>
        </div>
        <div class="page-hero-media">
          <img [src]="images.tech" [alt]="c().heroAlt" width="1200" height="960" fetchpriority="high" decoding="async" />
        </div>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="benefits-title">
      <div class="wrap">
        <div class="section-heading center">
          <div>
            <p class="eyebrow">{{ c().benefitsEyebrow }}</p>
            <h2 id="benefits-title" class="display h-lg">{{ c().benefitsHeading }}</h2>
          </div>
        </div>
        <div class="icon-rows">
          @for (benefit of c().benefits; track benefit.title) {
            <article>
              <span class="card-icon"><app-icon [name]="benefit.icon" /></span>
              <h3>{{ benefit.title }}</h3>
              <p>{{ benefit.text }}</p>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section-pad bg-sky" aria-labelledby="how-title">
      <div class="wrap">
        <div class="section-heading center">
          <div>
            <p class="eyebrow">{{ c().howEyebrow }}</p>
            <h2 id="how-title" class="display h-lg">{{ c().howHeading }}</h2>
          </div>
          <p class="heading-note">{{ c().howNote }}</p>
        </div>
        <ol class="steps row" style="--cols: 3; margin-bottom: 48px">
          @for (step of c().how; track step) {
            <li>{{ step }}</li>
          }
        </ol>
        <app-core-diagram />
      </div>
    </section>

    <section class="section-pad" aria-labelledby="modules-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ c().modulesEyebrow }}</p>
            <h2 id="modules-title" class="display h-lg">{{ c().modulesHeading }}</h2>
          </div>
          <p class="heading-note">{{ c().modulesNote }}</p>
        </div>
        <div class="showcase">
          @for (product of products; track product.slug) {
            <article class="showcase-card">
              <div class="showcase-art" [attr.data-kind]="product.kind">
                <app-icon [name]="iconOf(product)" [stroke]="1.4" />
                <span>{{ c().kinds[product.kind] }}</span>
              </div>
              <div class="showcase-body">
                @if (text(product).status; as status) {
                  <span class="badge warn">{{ status }}</span>
                }
                <h3 class="display h-md">{{ text(product).name }}</h3>
                <p class="lead-lg">{{ text(product).tagline ?? text(product).description }}</p>
                <ul class="checklist">
                  @for (feature of text(product).features.slice(0, 3); track feature) {
                    <li>{{ feature }}</li>
                  }
                </ul>
                <a class="button button-outline" [routerLink]="locale.url('technologyDetail', { slug: product.slug })">
                  {{ i18n.t('common.viewDetails') }}<span class="sr-only">: {{ text(product).name }}</span> <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section-pad bg-soft" aria-labelledby="why-title">
      <div class="wrap split reverse">
        <div>
          <p class="eyebrow">{{ c().whyEyebrow }}</p>
          <h2 id="why-title" class="display h-lg">{{ c().whyHeading[0] }} <em>{{ c().whyHeading[1] }}</em></h2>
          <ul class="checklist" style="margin-top: 28px">
            @for (item of c().why; track item) {
              <li>{{ item }}</li>
            }
          </ul>
          <div class="hero-actions">
            <a class="button button-dark" [routerLink]="locale.url('shop')">{{ c().shopCta }} <span aria-hidden="true">→</span></a>
            <a class="text-link" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().demoCta }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
        <div class="media-wave"><img [src]="images.hero" [alt]="c().imageAlt" width="1200" height="960" loading="lazy" decoding="async" /></div>
      </div>
      <div class="wrap scope-note" style="margin-top: 56px">
        <app-icon name="info" />
        <p style="margin: 0">{{ c().scope }}</p>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="faq-title">
      <div class="wrap-narrow">
        <div class="section-heading center">
          <div>
            <p class="eyebrow">{{ c().faqEyebrow }}</p>
            <h2 id="faq-title" class="display h-lg">{{ c().faqHeading }}</h2>
          </div>
        </div>
        <div class="faq">
          @for (faq of c().faqs; track faq.q) {
            <details><summary>{{ faq.q }}</summary><p>{{ faq.a }}</p></details>
          }
        </div>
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
            <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().demoCta }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Technology {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly images = IMAGES;
  protected readonly products = TECHNOLOGY;
  protected iconOf = (product: TechnologyProduct): IconName => PRODUCT_ICONS[product.slug];
  protected readonly c = computed(() => localized(TECHNOLOGY_PAGE, this.locale.locale()));

  protected text(product: TechnologyProduct) {
    return localized(product.content, this.locale.locale());
  }

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const c = this.c();
      const locale = this.locale.locale();
      seo.set(
        pageSeo('technology', locale, {
          title: c.seo.title,
          description: c.seo.description,
          jsonLd: [
            breadcrumb([{ name: this.i18n.t('nav.technology'), path: this.locale.url('technology') }], locale),
            {
              '@type': 'ItemList',
              name: c.modulesHeading,
              itemListElement: TECHNOLOGY.map((product, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: localized(product.content, locale).name,
                url: absoluteUrl(this.locale.url('technologyDetail', { slug: product.slug })),
              })),
            },
            faqPage(c.faqs),
          ],
        }),
      );
    });
  }
}
