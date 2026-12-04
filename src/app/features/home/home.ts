import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { IMAGES } from '../../core/images';
import { SeoService, faqPage, pageSeo } from '../../core/seo.service';
import { SITE } from '../../core/site.config';
import { localized } from '../../shared/models/localized';
import { CoreDiagram } from '../../shared/ui/core-diagram';
import { Icon } from '../../shared/ui/icon';
import { GUIDES } from '../guides/models/guides';
import { HOME_CONTENT } from './content/home.content';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CoreDiagram, Icon],
  template: `
    <section class="hero" aria-labelledby="home-title">
      <div class="hero-image" role="img" [attr.aria-label]="c().heroAlt" [style.background-image]="'url(' + images.hero + ')'"></div>
      <div class="hero-shade"></div>
      <div class="hero-content wrap">
        <p class="eyebrow">{{ c().eyebrow }}</p>
        <h1 id="home-title" class="display h-xl">{{ c().heading[0] }} <em>{{ c().heading[1] }}</em></h1>
        <p class="hero-copy">{{ c().intro }}</p>
        <div class="hero-actions">
          <a class="button button-dark" [routerLink]="coreUrl()">{{ c().primaryCta }} <span aria-hidden="true">→</span></a>
          <a class="button button-outline" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().secondaryCta }}</a>
        </div>
        <ul class="hero-badges">
          @for (badge of c().badges; track badge) {
            <li><app-icon name="check" [stroke]="2.4" />{{ badge }}</li>
          }
        </ul>
      </div>
    </section>

    <section class="benefit-strip" [attr.aria-label]="c().benefitsLabel">
      <div class="wrap benefits">
        @for (benefit of c().benefits; track benefit.title) {
          <article class="benefit">
            <span class="card-icon"><app-icon [name]="benefit.icon" /></span>
            <h3>{{ benefit.title }}</h3>
            <p>{{ benefit.text }}</p>
          </article>
        }
      </div>
    </section>

    <section class="section-pad" id="core" aria-labelledby="core-title">
      <div class="wrap split">
        <div>
          <p class="eyebrow">{{ c().coreEyebrow }}</p>
          <h2 id="core-title" class="display h-lg">{{ c().coreHeading }}</h2>
          <p class="lead-lg" style="margin: 22px 0 28px">{{ c().coreText }}</p>
          <ul class="checklist">
            @for (item of c().coreChecks; track item) {
              <li>{{ item }}</li>
            }
          </ul>
          <a class="button button-dark" [routerLink]="coreUrl()">{{ c().coreCta }} <span aria-hidden="true">→</span></a>
        </div>
        <div class="media-wave">
          <img [src]="images.tech" [alt]="c().coreAlt" width="1200" height="960" loading="lazy" decoding="async" />
          <p class="media-note"><strong>{{ c().coreNote.title }}</strong>{{ c().coreNote.text }}</p>
        </div>
      </div>
    </section>

    <section class="section-pad bg-sky" aria-labelledby="stages-title">
      <div class="wrap">
        <div class="section-heading center">
          <div>
            <p class="eyebrow">{{ c().stagesEyebrow }}</p>
            <h2 id="stages-title" class="display h-lg">{{ c().stagesHeading }}</h2>
          </div>
          <p class="heading-note">{{ c().stagesNote }}</p>
        </div>
        <app-core-diagram />
        <div class="service-grid two" style="margin-top: 48px">
          @for (stage of c().stages; track stage.title) {
            <article class="service-card">
              <div class="card-content">
                <span class="badge">{{ stage.badge }}</span>
                <h3>{{ stage.title }}</h3>
                <p>{{ stage.text }}</p>
                <ul class="checklist" style="margin: 0">
                  @for (point of stage.points; track point) {
                    <li>{{ point }}</li>
                  }
                </ul>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="devices-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ c().devicesEyebrow }}</p>
            <h2 id="devices-title" class="display h-lg">{{ c().devicesHeading }}</h2>
          </div>
          <p class="heading-note">{{ c().devicesNote }}</p>
        </div>
        <div class="device-grid">
          @for (device of c().devices; track device.name) {
            <article class="device" [class.first]="device.first">
              <span class="device-status">{{ device.status }}</span>
              <h3>{{ device.name }}</h3>
              <p>{{ device.text }}</p>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section-pad bg-soft" aria-labelledby="lines-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ c().linesEyebrow }}</p>
            <h2 id="lines-title" class="display h-lg">{{ c().linesHeading }}</h2>
          </div>
          <p class="heading-note">{{ c().linesNote }}</p>
        </div>
        <div class="service-grid">
          @for (line of c().lines; track line.title) {
            <article class="photo-card">
              <div class="photo"><img [src]="images[line.image]" [alt]="line.alt" width="800" height="550" loading="lazy" decoding="async" /></div>
              <div class="body">
                <h3>{{ line.title }}</h3>
                <p>{{ line.text }}</p>
                <a class="arrow-link stretched" [routerLink]="locale.url(line.routeId)">{{ line.cta }} <span aria-hidden="true">→</span></a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section-pad" aria-labelledby="process-title">
      <div class="wrap">
        <div class="section-heading center">
          <div>
            <p class="eyebrow">{{ c().processEyebrow }}</p>
            <h2 id="process-title" class="display h-lg">{{ c().processHeading }}</h2>
          </div>
        </div>
        <ol class="steps row">
          @for (step of c().process; track step) {
            <li>{{ step }}</li>
          }
        </ol>
        <div class="scope-note" style="margin-top: 32px">
          <app-icon name="info" style="width: 24px; height: 24px; color: #a46b00" />
          <p style="margin: 0">{{ c().scope }}</p>
        </div>
      </div>
    </section>

    <section class="section-pad bg-soft" aria-labelledby="faq-title">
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

    <section class="section-pad" aria-labelledby="guides-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ c().guidesEyebrow }}</p>
            <h2 id="guides-title" class="display h-md">{{ c().guidesHeading }}</h2>
          </div>
          <a class="button button-outline" [routerLink]="locale.url('guides')">{{ i18n.t('guides.all') }} <span aria-hidden="true">→</span></a>
        </div>
        <div class="service-grid">
          @for (guide of guides(); track guide.slug) {
            <article class="service-card">
              <div class="card-content">
                <span class="card-icon" style="width: 44px; height: 44px; border-radius: 12px"><app-icon name="book" style="width: 22px; height: 22px" /></span>
                <h3>{{ guide.title }}</h3>
                <p>{{ guide.description }}</p>
                <a class="arrow-link stretched" [routerLink]="[locale.url('guides'), guide.slug]">{{ i18n.t('guides.read') }} <span aria-hidden="true">→</span></a>
              </div>
            </article>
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
            <a class="button button-dark" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tecnologia' }">{{ c().ctaPrimary }} <span aria-hidden="true">→</span></a>
            <a class="button button-white" [routerLink]="locale.url('technology')">{{ c().ctaSecondary }}</a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class Home {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly images = IMAGES;
  protected readonly c = computed(() => localized(HOME_CONTENT, this.locale.locale()));
  protected readonly coreUrl = computed(() => this.locale.url('technologyDetail', { slug: 'embarcarte-core' }));
  protected readonly guides = computed(() =>
    GUIDES.slice(0, 3).map((guide) => ({ slug: guide.slug, ...localized(guide.content, this.locale.locale()) })),
  );

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const c = this.c();
      const locale = this.locale.locale();
      seo.set(
        pageSeo('home', locale, {
          title: c.seo.title,
          description: c.seo.description,
          image: undefined,
          jsonLd: [
            {
              '@type': 'Organization',
              '@id': `${SITE.url}/#organization`,
              name: SITE.name,
              url: SITE.url,
              logo: `${SITE.url}/icon-512.png`,
              email: SITE.email,
              description: c.seo.organization,
              knowsAbout:
                locale === 'en'
                  ? ['Marine electronics', 'Boat instruments', 'Navigation', 'Boat delivery', 'Sailing experiences']
                  : ['Electrónica náutica', 'Instrumentación náutica', 'Navegación', 'Traslado de embarcaciones', 'Experiencias náuticas'],
              ...(SITE.social.length ? { sameAs: SITE.social } : {}),
            },
            {
              '@type': 'WebSite',
              '@id': `${SITE.url}/#website`,
              name: SITE.name,
              url: SITE.url,
              inLanguage: locale === 'en' ? 'en' : 'es-ES',
              publisher: { '@id': `${SITE.url}/#organization` },
            },
            faqPage(c.faqs),
          ],
        }),
      );
    });
  }
}
