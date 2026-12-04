import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { ShopProduct, formatPrice } from '../../core/models';
import { SAMPLE_PRODUCTS, SampleProduct, sampleText, searchSamples } from '../../core/sample-products';
import { SeoService, breadcrumb, pageSeo } from '../../core/seo.service';
import { absoluteUrl } from '../../core/site.config';
import { IMAGES } from '../../core/images';
import { Icon, IconName } from '../../shared/ui/icon';
import { ProductImage } from '../../shared/ui/product-image';
import { productText } from './product-text';

/** Icon shown for a sample without a photo, by its (English) category. */
const SAMPLE_ICONS: Record<string, IconName> = { Wind: 'wind', Autopilot: 'sail', Navigation: 'compass', Sensors: 'waves', Connectivity: 'layers' };

@Component({
  selector: 'app-shop-list',
  styleUrl: './shop-list.css',
  imports: [RouterLink, ProductImage, Icon],
  template: `
    <section class="page-hero compact">
      <div class="wrap compact-grid">
        <div>
          <nav class="crumbs" [attr.aria-label]="i18n.t('a11y.breadcrumb')">
            <a [routerLink]="locale.url('home')">{{ i18n.t('nav.home') }}</a> / <span>{{ i18n.t('shop.eyebrow') }}</span>
          </nav>
          <p class="eyebrow">{{ i18n.t('shop.eyebrow') }}</p>
          <h1 class="display h-xl">{{ i18n.t('shop.title') }} <em>{{ i18n.t('shop.titleEm') }}</em></h1>
          <p class="lead">{{ i18n.t('shop.lead') }}</p>
        </div>
        <ul class="promise-list">
          <li><span class="card-icon"><app-icon name="support" /></span>{{ i18n.t('shop.promise1') }}</li>
          <li><span class="card-icon"><app-icon name="wrench" /></span>{{ i18n.t('shop.promise2') }}</li>
          <li><span class="card-icon"><app-icon name="package" /></span>{{ i18n.t('shop.promise3') }}</li>
        </ul>
      </div>
    </section>

    <section id="catalogue" class="section-tight" aria-labelledby="catalogue-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ i18n.t('shop.catalogueEyebrow') }}</p>
            <h2 id="catalogue-title" class="display h-lg">{{ i18n.t('shop.catalogueTitle') }}</h2>
          </div>
        </div>
        @if (error()) {
          <p class="empty">{{ i18n.t('shop.error') }}</p>
        } @else if (products() === null) {
          <p class="empty">{{ i18n.t('common.loading') }}</p>
        } @else if (products()!.length === 0) {
          <div class="empty-state panel">
            <span class="card-icon"><app-icon name="package" /></span>
            <h2 class="dash-title">{{ i18n.t('shop.soonTitle') }}</h2>
            <p class="muted">{{ i18n.t('shop.soonText') }} <a class="text-link" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tienda' }">{{ i18n.t('shop.soonCta') }}</a>.</p>
          </div>
        } @else {
          <div class="product-grid">
            @for (p of products(); track p.id) {
              <article class="product-card">
                <div class="product-media"><app-product-image [src]="p.image" [alt]="textOf(p).name" /></div>
                <div class="product-body">
                  <span class="product-cat" [attr.lang]="contentLangOf(p)">{{ textOf(p).category }}</span>
                  <h3><a class="stretched" [attr.lang]="contentLangOf(p)" [routerLink]="locale.url('shopDetail', { slug: p.slug })">{{ textOf(p).name }}</a></h3>
                  <p [attr.lang]="contentLangOf(p)">{{ textOf(p).summary }}</p>
                  <div class="product-foot">
                    <span class="price">{{ price(p.price_cents) }}</span>
                    @if (p.stock > 0) {
                      <button class="button button-dark button-small raise" type="button" (click)="cart.add(p)">
                        <app-icon name="bag" /> {{ i18n.t('shop.add') }}
                      </button>
                    } @else {
                      <span class="badge off">{{ i18n.t('shop.soldOut') }}</span>
                    }
                  </div>
                </div>
              </article>
            }
          </div>
        }
      </div>
    </section>

    <section class="section-tight" style="padding-top: 0">
      <div class="wrap">
        <div class="promo-band">
          <img [src]="images.tech" alt="" width="1200" height="960" loading="lazy" decoding="async" />
          <div class="promo-body">
            <span class="badge warn">{{ i18n.t('shop.promoEyebrow') }}</span>
            <h2 class="display h-lg">{{ i18n.t('shop.promoTitle') }}</h2>
            <p>{{ i18n.t('shop.promoText') }}</p>
            <a class="button button-white" [routerLink]="locale.url('technologyDetail', { slug: 'embarcarte-core' })">{{ i18n.t('shop.promoCta') }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>

    <section class="section-pad bg-soft" aria-labelledby="samples-title">
      <div class="wrap">
        <div class="section-heading">
          <div>
            <p class="eyebrow">{{ i18n.t('shop.samplesEyebrow') }}</p>
            <h2 id="samples-title" class="display h-lg">{{ i18n.t('shop.samplesTitle') }}</h2>
          </div>
          <p class="heading-note">{{ i18n.t('shop.samplesNote') }}</p>
        </div>
        <div class="toolbar">
          <div class="search-field">
            <label class="sr-only" for="sample-search">{{ i18n.t('shop.search') }}</label>
            <app-icon name="search" />
            <input id="sample-search" type="search" [placeholder]="i18n.t('shop.searchPlaceholder')" (input)="search.set($any($event.target).value)" />
          </div>
          <div class="chips" role="group" [attr.aria-label]="i18n.t('shop.categories')">
            <button type="button" class="chip" [attr.aria-pressed]="category() === ''" (click)="category.set('')">{{ i18n.t('shop.allCategories') }}</button>
            @for (cat of categories(); track cat) {
              <button type="button" class="chip" [attr.aria-pressed]="category() === cat" (click)="category.set(cat)">{{ cat }}</button>
            }
          </div>
        </div>
        <div class="sample-grid">
          @for (item of filteredSamples(); track item.slug) {
            <article class="sample-card">
              <div class="sample-thumb">
                @if (item.image) {
                  <img [src]="item.image" alt="" loading="lazy" decoding="async" />
                } @else {
                  <app-icon [name]="iconOf(item)" />
                }
              </div>
              <div>
                <span class="product-cat">{{ sampleOf(item).category }} · {{ i18n.t('shop.sampleBadge') }}</span>
                <h3><a class="stretched" [routerLink]="locale.url('shopSample', { slug: item.slug })">{{ sampleOf(item).name }}</a></h3>
                <p>{{ sampleOf(item).summary }}</p>
              </div>
              <span class="sample-go" aria-hidden="true">→</span>
            </article>
          } @empty {
            <p class="empty">{{ i18n.t('shop.noResults') }}</p>
          }
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="wrap help-strip">
        <span class="card-icon"><app-icon name="support" /></span>
        <div>
          <h2>{{ i18n.t('shop.helpTitle') }}</h2>
          <p>{{ i18n.t('shop.helpText') }}</p>
        </div>
        <a class="button button-outline" [routerLink]="locale.url('contact')" [queryParams]="{ tema: 'tienda' }">{{ i18n.t('shop.helpCta') }} <span aria-hidden="true">→</span></a>
      </div>
    </section>
  `,
})
export class ShopList {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly cart = inject(CartService);
  protected readonly images = IMAGES;
  protected readonly search = signal('');
  protected readonly products = signal<ShopProduct[] | null>(null);
  protected readonly error = signal(false);

  protected readonly category = signal('');
  protected readonly categories = computed(() => [...new Set(SAMPLE_PRODUCTS.map((p) => this.sampleOf(p).category))]);
  protected readonly filteredSamples = computed(() =>
    searchSamples(this.search(), this.locale.locale()).filter((p) => !this.category() || this.sampleOf(p).category === this.category()),
  );
  protected iconOf = (sample: SampleProduct): IconName => SAMPLE_ICONS[sample.categoryEn] ?? 'anchor';

  protected sampleOf = (sample: SampleProduct) => sampleText(sample, this.locale.locale());
  protected textOf = (product: ShopProduct) => productText(product, this.locale.locale());
  protected price = (cents: number) => formatPrice(cents, this.locale.locale());
  /** Marks product copy that falls back to Spanish while the page itself is English. */
  protected contentLangOf = (product: ShopProduct) =>
    this.locale.locale() === 'en' && !productText(product, 'en').translated ? 'es' : null;

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const locale = this.locale.locale();
      const products = this.products();
      seo.set(
        pageSeo('shop', locale, {
          title: this.i18n.t('shop.seoTitle'),
          description: this.i18n.t('shop.seoDescription'),
          jsonLd: [
            breadcrumb([{ name: this.i18n.t('nav.shop'), path: this.locale.url('shop', undefined, locale) }], locale),
            // The list is published only once the catalogue has loaded, so the
            // markup never names products that are not on the page.
            ...(products?.length
              ? [
                  {
                    '@type': 'ItemList',
                    itemListElement: products.map((p, i) => ({
                      '@type': 'ListItem',
                      position: i + 1,
                      url: absoluteUrl(this.locale.url('shopDetail', { slug: p.slug }, locale)),
                      name: productText(p, locale).name,
                    })),
                  },
                ]
              : []),
          ],
        }),
      );
    });

    inject(HttpClient)
      .get<ShopProduct[]>('/api/shop/products')
      .subscribe({
        next: (products) => this.products.set(products),
        error: () => this.error.set(true),
      });
  }
}
