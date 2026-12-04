import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { SeoService, breadcrumb, pageSeo } from '../../core/seo.service';
import { absoluteUrl } from '../../core/site.config';
import { Icon } from '../../shared/ui/icon';
import { localized } from '../../shared/models/localized';
import { GUIDES_PAGE } from './content/guides-page.content';
import { IMAGES } from '../../core/images';
import { FEATURED_GUIDES, GUIDES, GUIDE_TOPIC, GUIDE_TOPICS, GuideSlug, GuideTopic, findGuide, readingMinutes } from './models/guides';

/** Photo that illustrates each topic. */
const TOPIC_IMAGE: Record<GuideTopic, keyof typeof IMAGES> = { instrumentos: 'manifesto', cartas: 'coast', ais: 'transfers', datos: 'tech', piloto: 'hero', travesias: 'services' };
const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

@Component({
  selector: 'app-guides',
  styleUrl: './guides.css',
  imports: [RouterLink, Icon],
  template: `
    @if (text(); as article) {
      <section class="page-hero compact">
        <div class="wrap article-head">
          <div>
            <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
              <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> /
              <a [routerLink]="locale.url('guides')">{{ i18n.t('nav.guides') }}</a>
            </nav>
            <span class="topic-tag">{{ c().topics[topicOf(guide()!.slug)] }}</span>
            <h1 class="display h-lg">{{ article.title }}</h1>
            <p class="lead">{{ article.description }}</p>
            <ul class="meta-row">
              <li><app-icon name="clock" /> {{ minutesOf(allSections()) }} {{ c().minutes }}</li>
              <li><app-icon name="book" /> {{ c().detailEyebrow }}</li>
              <li>
                <a class="text-link" [routerLink]="locale.url('guideDetail', { slug: guide()!.slug }, locale.otherLocale())" [attr.hreflang]="locale.otherLocale()">
                  {{ i18n.t('guides.otherLanguage') }}
                </a>
              </li>
            </ul>
          </div>
          <img class="article-media" [src]="imageOf(guide()!.slug)" alt="" width="1200" height="800" fetchpriority="high" decoding="async" />
        </div>
      </section>
      <section class="section-pad">
        <div class="wrap article-grid">
          <aside class="article-aside">
            <nav class="toc" [attr.aria-label]="c().tocHeading">
              <p class="footer-title">{{ c().tocHeading }}</p>
              <ol>
                @for (section of allSections(); track $index) {
                  <li><a [routerLink]="[]" [fragment]="'s' + ($index + 1)">{{ section[0] }}</a></li>
                }
              </ol>
            </nav>
            <div class="aside-cta">
              <span class="card-icon"><app-icon name="compass" /></span>
              <h2>{{ c().asideHeading }}</h2>
              <p>{{ c().asideText }}</p>
              <a class="text-link" [routerLink]="locale.url('technology')">{{ c().asideCta }} <span aria-hidden="true">→</span></a>
            </div>
          </aside>
          <article class="prose">
            @for (section of allSections(); track $index) {
              <h2 [id]="'s' + ($index + 1)">{{ section[0] }}</h2>
              <p>{{ section[1] }}</p>
            }
            @if (guide()!.sources; as sources) {
              <div class="sources">
                <h2>{{ c().sourcesHeading }}</h2>
                <ul>
                  @for (source of sources; track source.url) {
                    <li><a [href]="source.url" target="_blank" rel="noopener noreferrer">{{ source.label }}</a></li>
                  }
                </ul>
              </div>
            }
            <p><a class="text-link" [routerLink]="locale.url('guides')">← {{ c().backToList }}</a></p>
          </article>
        </div>
      </section>
      @if (related().length) {
        <section class="section-pad bg-soft" aria-labelledby="related-title">
          <div class="wrap">
            <div class="section-heading">
              <h2 id="related-title" class="display h-md">{{ c().relatedHeading }}</h2>
              <a class="text-link" [routerLink]="locale.url('guides')">{{ i18n.t('guides.all') }} <span aria-hidden="true">→</span></a>
            </div>
            <div class="guide-grid">
              @for (item of related(); track item.slug) {
                <article class="guide-card">
                  <span class="topic-tag">{{ c().topics[topicOf(item.slug)] }}</span>
                  <h3><a class="stretched" [routerLink]="locale.url('guideDetail', { slug: item.slug })">{{ item.title }}</a></h3>
                  <p>{{ item.description }}</p>
                  <span class="guide-meta"><app-icon name="clock" /> {{ item.minutes }} {{ c().minutes }}</span>
                </article>
              }
            </div>
          </div>
        </section>
      }
    } @else {
      <section class="page-hero compact">
        <div class="wrap compact-grid">
          <div>
            <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
              <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('nav.guides') }}</span>
            </nav>
            <p class="eyebrow">{{ c().listEyebrow }}</p>
            <h1 class="display h-xl">{{ c().listHeading }}</h1>
            <p class="lead">{{ c().listLead }}</p>
          </div>
          <div class="guide-search panel">
            <label class="field-label" for="guide-search">{{ c().search }}</label>
            <div class="search-field">
              <app-icon name="search" />
              <input id="guide-search" type="search" [placeholder]="c().searchPlaceholder" (input)="query.set($any($event.target).value)" />
            </div>
            <p class="muted small">
              {{ guides().length }} {{ c().count }} ·
              <a class="text-link" [routerLink]="locale.url('guides', undefined, locale.otherLocale())" [attr.hreflang]="locale.otherLocale()">{{ i18n.t('guides.otherLanguage') }}</a>
            </p>
          </div>
        </div>
      </section>

      @if (!query() && !topic()) {
        <section class="section-tight" aria-labelledby="featured-title">
          <div class="wrap">
            <div class="section-heading">
              <div>
                <p class="eyebrow">{{ c().featuredEyebrow }}</p>
                <h2 id="featured-title" class="display h-md">{{ c().featuredHeading }}</h2>
              </div>
            </div>
            <div class="feature-guides">
              @for (item of featured(); track item.slug; let first = $first) {
                <article class="feature-guide" [class.lead-guide]="first">
                  <img [src]="imageOf(item.slug)" alt="" width="1200" height="800" loading="lazy" decoding="async" />
                  <div class="feature-guide-body">
                    <span class="topic-tag">{{ c().topics[topicOf(item.slug)] }}</span>
                    <h3><a class="stretched" [routerLink]="locale.url('guideDetail', { slug: item.slug })">{{ item.title }}</a></h3>
                    @if (first) {
                      <p>{{ item.description }}</p>
                    }
                    <span class="guide-meta"><app-icon name="clock" /> {{ item.minutes }} {{ c().minutes }}</span>
                  </div>
                </article>
              }
            </div>
          </div>
        </section>
      }

      <section class="section-pad bg-soft" aria-labelledby="all-title">
        <div class="wrap">
          <div class="section-heading">
            <h2 id="all-title" class="display h-md">{{ c().allHeading }}</h2>
          </div>
          <div class="chips" role="group" [attr.aria-label]="c().topicsLabel">
            <button type="button" class="chip" [attr.aria-pressed]="topic() === ''" (click)="topic.set('')">{{ c().allTopics }}</button>
            @for (t of topics; track t) {
              <button type="button" class="chip" [attr.aria-pressed]="topic() === t" (click)="topic.set(t)">{{ c().topics[t] }}</button>
            }
          </div>
          <div class="guide-grid">
            @for (item of filtered(); track item.slug) {
              <article class="guide-card">
                <span class="topic-tag">{{ c().topics[topicOf(item.slug)] }}</span>
                <h3><a class="stretched" [routerLink]="locale.url('guideDetail', { slug: item.slug })">{{ item.title }}</a></h3>
                <p>{{ item.description }}</p>
                <span class="guide-meta"><app-icon name="clock" /> {{ item.minutes }} {{ c().minutes }}</span>
              </article>
            } @empty {
              <p class="empty">{{ c().noResults }}</p>
            }
          </div>
        </div>
      </section>
    }
  `,
})
export class Guides {
  /** Route parameter; absent on the list page. */
  protected readonly slug = input<string>();
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly guides = computed(() =>
    GUIDES.map((guide) => {
      const text = localized(guide.content, this.locale.locale());
      const extra = guide.extra ? localized(guide.extra, this.locale.locale()) : [];
      return { slug: guide.slug, ...text, minutes: readingMinutes([...text.sections, ...extra]) };
    }),
  );
  protected readonly c = computed(() => localized(GUIDES_PAGE, this.locale.locale()));
  protected readonly guide = computed(() => (this.slug() ? findGuide(this.slug()!) : undefined));
  protected readonly text = computed(() => {
    const guide = this.guide();
    return guide ? localized(guide.content, this.locale.locale()) : undefined;
  });
  protected readonly extra = computed(() => {
    const extra = this.guide()?.extra;
    return extra ? localized(extra, this.locale.locale()) : undefined;
  });
  protected readonly allSections = computed(() => [...(this.text()?.sections ?? []), ...(this.extra() ?? [])]);
  protected readonly topics = GUIDE_TOPICS;
  protected readonly query = signal('');
  protected readonly topic = signal<GuideTopic | ''>('');
  protected readonly featured = computed(() => FEATURED_GUIDES.map((slug) => this.guides().find((g) => g.slug === slug)!));
  protected readonly filtered = computed(() => {
    const term = normalize(this.query().trim());
    return this.guides().filter(
      (g) => (!this.topic() || GUIDE_TOPIC[g.slug] === this.topic()) && (!term || normalize(`${g.title} ${g.description}`).includes(term)),
    );
  });
  protected readonly related = computed(() => {
    const guide = this.guide();
    return guide ? this.guides().filter((g) => g.slug !== guide.slug && GUIDE_TOPIC[g.slug] === GUIDE_TOPIC[guide.slug]).slice(0, 3) : [];
  });
  protected readonly topicOf = (slug: GuideSlug) => GUIDE_TOPIC[slug];
  protected readonly imageOf = (slug: GuideSlug) => IMAGES[TOPIC_IMAGE[GUIDE_TOPIC[slug]]];
  protected readonly minutesOf = readingMinutes;

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const locale = this.locale.locale();
      const c = this.c();
      const guide = this.guide();
      const text = this.text();
      const listPath = this.locale.url('guides');
      seo.set(
        pageSeo(guide ? 'guideDetail' : 'guides', locale, {
          ...(guide ? { params: { slug: guide.slug } } : {}),
          title: text?.title ?? c.listSeo.title,
          description: text?.description ?? c.listSeo.description,
          type: guide ? 'article' : 'website',
          jsonLd: [
            breadcrumb(
              [
                { name: this.i18n.t('nav.guides'), path: listPath },
                ...(text ? [{ name: text.title, path: this.locale.url('guideDetail', { slug: guide!.slug }) }] : []),
              ],
              locale,
            ),
            ...(text
              ? [
                  {
                    '@type': 'Article',
                    headline: text.title,
                    description: text.description,
                    inLanguage: locale,
                    mainEntityOfPage: absoluteUrl(this.locale.url('guideDetail', { slug: guide!.slug })),
                    publisher: { '@type': 'Organization', name: 'Embarcarte' },
                  },
                ]
              : []),
          ],
        }),
      );
    });
  }
}
