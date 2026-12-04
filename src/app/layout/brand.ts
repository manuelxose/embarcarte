import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../core/i18n/locale.service';
import { TranslationService } from '../core/i18n/translation.service';

@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  template: `
    <a class="brand" [routerLink]="locale.url('home')" [attr.aria-label]="i18n.t('a11y.brand')">
      <svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
        <path d="M21 3c6.6 7.6 9.1 15.6 8.3 24H21z" fill="#1776ad" />
        <path d="M18.6 8c-3.8 5.5-6.4 12-7.4 19h7.4z" fill="#67c6f1" />
        <path d="M4 31.6c4.5-3 9-3 13.5 0s9 3 13.5 0c2-1.3 4-1.8 5.6-1.4" fill="none" stroke="#17365d" stroke-width="2.6" stroke-linecap="round" />
        <path d="M9.5 36.6c3.6-2.2 7.2-2.2 10.8 0s7.2 2.2 10.8 0" fill="none" stroke="#67c6f1" stroke-width="2.2" stroke-linecap="round" />
      </svg>
      <span class="brand-name">embarc<span>arte</span></span>
    </a>
  `,
})
export class Brand {
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
}
