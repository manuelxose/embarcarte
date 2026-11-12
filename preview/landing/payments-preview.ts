import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MareaTheme } from '../../src/app/marea-design-system/theme/marea-theme';
import { MareaCatalogPaymentsPreview } from '../../src/app/marea-catalog/sections/section-payments-preview';
import { PAYMENTS_LABELS } from '../../src/app/marea-catalog/content/payments';

/**
 * Internal preview host for the MC-26 transaction screen.
 *
 * Applies non-indexable, non-public metadata and renders the real preview
 * section. No canonical, no alternative-language links, no social card, no
 * JSON-LD: a synthetic transaction test surface has no publication, indexation
 * or sale authorisation.
 */
@Component({
  selector: 'marea-payments-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MareaCatalogPaymentsPreview, MareaTheme],
  template: `
    <marea-theme [mode]="'web-light'" [locale]="locale()">
      <a class="skip" href="#mc26-main">{{ labels.skipLink[locale()] }}</a>
      <div class="classification" role="region" [attr.aria-label]="labels.previewLabel[locale()]">
        <p class="banner" data-mc26-classification>
          {{ labels.bannerClassification[locale()] }}
        </p>
        <p class="detail">{{ labels.bannerDetail[locale()] }}</p>
        <p class="provisional">{{ labels.provisionalBrand[locale()] }}</p>
      </div>
      <main id="mc26-main" tabindex="-1" data-mc26-payments-main>
        <marea-catalog-payments-preview [locale]="locale()" />
      </main>
    </marea-theme>
  `,
  styles: `
    :host {
      display: block;
      min-block-size: 100%;
    }
    .classification {
      border-block-end: var(--marea-border-width-hairline) solid var(--marea-border-strong);
      background: var(--marea-internal-banner-surface);
      color: var(--marea-internal-banner-text);
      display: grid;
      gap: var(--marea-space-2);
      padding: var(--marea-space-3) var(--marea-space-4);
    }
    .banner,
    .detail,
    .provisional {
      margin: 0;
      font-family: var(--marea-font-body);
      font-size: var(--marea-type-meta-size);
      line-height: var(--marea-type-meta-line-height);
      overflow-wrap: break-word;
    }
    .banner {
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .provisional {
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    #mc26-main {
      padding-block: var(--marea-space-5);
    }
    #mc26-main:focus-visible {
      outline: var(--marea-focus-width) var(--marea-focus-style) var(--marea-focus-ring);
    }
    .skip {
      position: fixed;
      inset-block-start: var(--marea-space-3);
      inset-inline-start: var(--marea-space-3);
      z-index: 50;
      transform: translateY(calc(-100% - var(--marea-space-6)));
      padding: var(--marea-space-2) var(--marea-space-4);
      background: var(--marea-surface-raised);
      color: var(--marea-text-primary);
      border-radius: var(--marea-radius-control);
      text-decoration: none;
    }
    .skip:focus-visible {
      transform: translateY(0);
      outline: var(--marea-focus-width) var(--marea-focus-style) var(--marea-focus-ring);
    }
  `,
})
export class PaymentsPreview {
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  readonly labels = PAYMENTS_LABELS;

  /** Route data is untrusted input: anything but 'en' falls back to ES. */
  readonly locale = computed<'es' | 'en'>(() =>
    this.route.snapshot.data['locale'] === 'en' ? 'en' : 'es',
  );

  constructor() {
    const locale = this.locale();
    this.title.setTitle(
      `${PAYMENTS_LABELS['heading'][locale]} — ${PAYMENTS_LABELS['previewLabel'][locale]}`,
    );
    this.document.documentElement.lang = locale === 'es' ? 'es-ES' : 'en';
    this.document.documentElement.setAttribute('data-marea-preview', 'internal-not-published');
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow, noarchive' });
    this.meta.updateTag({
      name: 'description',
      content: PAYMENTS_LABELS['bannerClassification'][locale],
    });
    this.meta.updateTag({ name: 'marea-publication', content: 'NOT_AUTHORIZED' });
  }
}
