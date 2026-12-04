import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { mountGoogleButton } from '../../core/google-identity';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { SeoService } from '../../core/seo.service';
import { IMAGES } from '../../core/images';
import { SITE } from '../../core/site.config';
import { Icon } from '../../shared/ui/icon';
import type { TranslationKey } from '../../i18n/dictionary';

const AUTH_ERRORS: Record<number, TranslationKey> = {
  401: 'auth.badCredentials',
  409: 'auth.emailTaken',
  429: 'auth.tooManyAttempts',
};

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  template: `
    <section class="auth-page">
      <div class="wrap auth-split">
        <div class="auth-aside">
          <img [src]="images.hero" alt="" width="1200" height="1400" decoding="async" />
          <div class="auth-aside-body">
            <p class="eyebrow">{{ i18n.t('auth.seoTitle') }}</p>
            <h1 class="display h-lg">{{ i18n.t('auth.welcomeTitle') }}</h1>
            <p>{{ i18n.t('auth.welcomeText') }}</p>
            <ul class="trust">
              <li><app-icon name="package" />{{ i18n.t('auth.benefitOrders') }}</li>
              <li><app-icon name="user" />{{ i18n.t('auth.benefitDetails') }}</li>
              <li><app-icon name="support" />{{ i18n.t('auth.benefitSupport') }}</li>
            </ul>
          </div>
        </div>
        <div class="panel auth-card">
          <div class="tabs" role="tablist">
            <button type="button" role="tab" [class.on]="mode() === 'login'" [attr.aria-selected]="mode() === 'login'" (click)="mode.set('login')">{{ i18n.t('auth.signIn') }}</button>
            <button type="button" role="tab" [class.on]="mode() === 'register'" [attr.aria-selected]="mode() === 'register'" (click)="mode.set('register')">{{ i18n.t('auth.register') }}</button>
          </div>
          <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (mode() === 'register') {
              <label for="name">{{ i18n.t('auth.name') }}</label>
              <input id="name" formControlName="name" autocomplete="name" />
            }
            <label for="email">{{ i18n.t('auth.email') }}</label>
            <input id="email" type="email" formControlName="email" autocomplete="email" />
            <label for="password">{{ i18n.t('auth.password') }}</label>
            <input id="password" type="password" formControlName="password"
                   [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" />
            @if (mode() === 'register') {
              <p class="form-hint" style="margin: -10px 0 16px">{{ i18n.t('auth.passwordHint') }}</p>
              <label class="check">
                <input type="checkbox" formControlName="consent" />
                <span>{{ i18n.t('auth.consent') }} <a [routerLink]="locale.url('privacy')">{{ i18n.t('common.privacyPolicy') }}</a>.</span>
              </label>
            }
            @if (error()) {
              <p class="error" role="alert">{{ error() }}</p>
            }
            <button class="button button-dark button-block" type="submit" [disabled]="sending()">
              {{ i18n.t(mode() === 'login' ? 'auth.signIn' : 'auth.register') }} <span aria-hidden="true">→</span>
            </button>
          </form>

          <div class="google-divider"><span>{{ i18n.t('auth.or') }}</span></div>
          <div #googleButton class="google-button" [attr.aria-busy]="sending()"></div>
          @if (googleError()) {
            <p class="error" role="alert">{{ googleError() }}</p>
          }

          <p class="form-hint">{{ i18n.t('auth.forgot', { email: site.email }) }}</p>
        </div>
      </div>
    </section>
  `,
})
export class Login implements AfterViewInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly returnUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('volver');
  private readonly googleButton = viewChild<ElementRef<HTMLDivElement>>('googleButton');
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly site = SITE;
  protected readonly images = IMAGES;
  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected readonly googleError = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    consent: [false],
  });

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      seo.set({
        title: this.i18n.t('auth.seoTitle'),
        description: this.i18n.t('auth.seoDescription'),
        path: this.locale.url('login'),
        language: this.locale.locale(),
        noindex: true,
      });
    });
    void this.auth.load().then((user) => user && this.redirect(user.role));
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const element = this.googleButton()?.nativeElement;
    if (!element) return;
    void mountGoogleButton(element, this.locale.locale(), (credential) => {
      void this.googleLogin(credential);
    }).catch(() => {
      this.googleError.set(this.i18n.t('auth.googleUnavailable'));
    });
  }

  private async googleLogin(credential: string): Promise<void> {
    if (this.sending()) return;
    this.sending.set(true);
    this.googleError.set('');
    this.error.set('');
    try {
      const user = await this.auth.loginWithGoogle(credential);
      this.redirect(user.role);
    } catch (err) {
      const status = err instanceof HttpErrorResponse ? err.status : 0;
      const code = err instanceof HttpErrorResponse ? err.error?.error : '';
      this.googleError.set(
        this.i18n.t(
          status === 409
            ? code === 'google_email_exists'
              ? 'auth.googleExists'
              : 'auth.googleConflict'
            : status === 429
              ? 'auth.tooManyAttempts'
              : 'auth.googleError',
        ),
      );
    } finally {
      this.sending.set(false);
    }
  }

  protected async submit(): Promise<void> {
    const { name, email, password, consent } = this.form.getRawValue();
    const register = this.mode() === 'register';
    if (this.form.invalid || (register && (!name.trim() || password.length < 8 || !consent))) {
      this.error.set(this.i18n.t(register ? 'auth.invalidRegister' : 'auth.invalidLogin'));
      return;
    }
    this.sending.set(true);
    this.error.set('');
    try {
      const user = register ? await this.auth.register(name, email, password) : await this.auth.login(email, password);
      this.redirect(user.role);
    } catch (err) {
      const status = err instanceof HttpErrorResponse ? err.status : 0;
      const code = err instanceof HttpErrorResponse ? err.error?.error : '';
      const key =
        status === 409 && code === 'email_taken_google'
          ? 'auth.emailGoogle'
          : status === 400
            ? register
              ? 'auth.invalidRegister'
              : 'auth.invalidLogin'
            : (AUTH_ERRORS[status] ?? 'error.generic');
      this.error.set(this.i18n.t(key));
    } finally {
      this.sending.set(false);
    }
  }

  private redirect(role: string): void {
    const safe = this.returnUrl?.startsWith('/') && !this.returnUrl.startsWith('//') ? this.returnUrl : null;
    void this.router.navigateByUrl(safe ?? (role === 'admin' ? '/admin' : this.locale.url('account')));
  }
}
