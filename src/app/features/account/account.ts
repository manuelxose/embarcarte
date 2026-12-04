import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { LocaleService } from '../../core/i18n/locale.service';
import { TranslationService } from '../../core/i18n/translation.service';
import { OrderSummary, User, formatDate, formatPrice } from '../../core/models';
import { SeoService } from '../../core/seo.service';
import { Icon } from '../../shared/ui/icon';
import { StatusBadge } from '../../shared/ui/status-badge';
import { paymentLabel } from './payment-label';

interface Feedback {
  readonly text: string;
  readonly ok: boolean;
}

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink, StatusBadge, Icon],
  template: `
    <section class="page-strip">
      <div class="wrap account-head">
        <span class="avatar" aria-hidden="true">{{ initial() }}</span>
        <div>
          <p class="eyebrow">{{ i18n.t('account.nav') }}</p>
          <h1 class="display h-lg">{{ i18n.t('account.greeting', { name: auth.user()?.name ?? '' }) }}</h1>
          <p class="lead-lg">{{ i18n.t('account.lead') }}</p>
        </div>
      </div>
    </section>

    <div class="wrap dash">
      <nav class="dash-nav" [attr.aria-label]="i18n.t('account.nav')">
        <button type="button" [class.active]="tab() === 'orders'" [attr.aria-current]="tab() === 'orders' ? 'page' : null" (click)="tab.set('orders')"><app-icon name="package" />{{ i18n.t('account.orders') }}</button>
        <button type="button" [class.active]="tab() === 'profile'" [attr.aria-current]="tab() === 'profile' ? 'page' : null" (click)="tab.set('profile')"><app-icon name="user" />{{ i18n.t('account.profile') }}</button>
        @if (auth.isAdmin()) {
          <a routerLink="/admin"><app-icon name="settings" />{{ i18n.t('account.admin') }}</a>
        }
        <button type="button" class="dash-signout" (click)="logout()"><app-icon name="logout" />{{ i18n.t('account.signOut') }}</button>
      </nav>

      <div>
        @if (tab() === 'orders') {
          <h2 class="dash-title">{{ i18n.t('account.orders') }}</h2>
          @if (orders() === null) {
            <p class="muted">{{ i18n.t('account.loadingOrders') }}</p>
          } @else if (!orders()!.length) {
            <div class="panel empty-state">
              <span class="card-icon"><app-icon name="package" /></span>
              <p class="muted">{{ i18n.t('account.noOrders') }}</p>
              <a class="button button-dark" [routerLink]="locale.url('shop')">{{ i18n.t('cart.goShop') }} <span aria-hidden="true">→</span></a>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="data">
                <thead><tr><th>{{ i18n.t('account.order') }}</th><th>{{ i18n.t('account.date') }}</th><th>{{ i18n.t('account.status') }}</th><th>{{ i18n.t('account.payment') }}</th><th class="num">{{ i18n.t('account.total') }}</th></tr></thead>
                <tbody>
                  @for (o of orders(); track o.id) {
                    <tr class="clickable" (click)="open(o.id)">
                      <td><a [routerLink]="orderPath(o.id)"><strong>#{{ o.id }}</strong></a></td>
                      <td>{{ date(o.created_at) }}</td>
                      <td><app-status-badge [status]="o.status" /></td>
                      <td>{{ paymentOf(o.payment_method) }}</td>
                      <td class="num"><strong>{{ price(o.total_cents) }}</strong></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        } @else {
          <h2 class="dash-title">{{ i18n.t('account.profile') }}</h2>
          <div class="profile-grid">
            <form class="panel form" [formGroup]="profile" (ngSubmit)="saveProfile()">
              <h3 class="form-step"><app-icon name="user" />{{ i18n.t('account.contactHeading') }}</h3>
              <label for="name">{{ i18n.t('account.name') }}</label>
              <input id="name" formControlName="name" autocomplete="name" />
              <label for="email">{{ i18n.t('account.email') }}</label>
              <input id="email" [value]="auth.user()?.email" disabled />
              <label for="phone">{{ i18n.t('account.phone') }}</label>
              <input id="phone" type="tel" formControlName="phone" autocomplete="tel" />
              <label for="address">{{ i18n.t('account.address') }}</label>
              <textarea id="address" rows="3" formControlName="address" autocomplete="street-address"></textarea>
              @if (profileMsg(); as feedback) {
                <p [class]="feedback.ok ? 'success' : 'error'" role="status">{{ feedback.text }}</p>
              }
              <button class="button button-dark" type="submit">{{ i18n.t('account.save') }}</button>
            </form>

            <form class="panel form" [formGroup]="password" (ngSubmit)="savePassword()">
              <h3 class="form-step"><app-icon name="lock" />{{ i18n.t('account.changePassword') }}</h3>
              <label for="current">{{ i18n.t('account.currentPassword') }}</label>
              <input id="current" type="password" formControlName="current" autocomplete="current-password" />
              <label for="next">{{ i18n.t('account.newPassword') }}</label>
              <input id="next" type="password" formControlName="next" autocomplete="new-password" />
              @if (passwordMsg(); as feedback) {
                <p [class]="feedback.ok ? 'success' : 'error'" role="status">{{ feedback.text }}</p>
              }
              <button class="button button-outline" type="submit">{{ i18n.t('account.changePassword') }}</button>
            </form>
          </div>
        }
      </div>
    </div>
  `,
})
export class Account {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly auth = inject(AuthService);
  protected readonly locale = inject(LocaleService);
  protected readonly i18n = inject(TranslationService);
  protected readonly tab = signal<'orders' | 'profile'>('orders');
  protected readonly orders = signal<OrderSummary[] | null>(null);
  protected readonly initial = computed(() => (this.auth.user()?.name.trim()[0] ?? '·').toUpperCase());
  protected readonly profileMsg = signal<Feedback | null>(null);
  protected readonly passwordMsg = signal<Feedback | null>(null);

  protected readonly profile = this.fb.group({ name: ['', Validators.required], phone: [''], address: [''] });
  protected readonly password = this.fb.group({
    current: ['', Validators.required],
    next: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected price = (cents: number) => formatPrice(cents, this.locale.locale());
  protected date = (sqlDate: string) => formatDate(sqlDate, this.locale.locale());
  protected paymentOf = (method: OrderSummary['payment_method']) => paymentLabel(method, this.locale.locale());
  protected orderPath = (id: number) => this.locale.url('orderDetail', { id: String(id) });

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      seo.set({
        title: this.i18n.t('account.seoTitle'),
        description: this.i18n.t('account.seoDescription'),
        path: this.locale.url('account'),
        language: this.locale.locale(),
        noindex: true,
      });
    });

    const user = this.auth.user();
    if (user) this.profile.patchValue(user);
    this.http.get<OrderSummary[]>('/api/orders').subscribe((o) => this.orders.set(o));
  }

  protected open(id: number): void {
    void this.router.navigateByUrl(this.orderPath(id));
  }

  protected async saveProfile(): Promise<void> {
    if (this.profile.invalid) {
      this.profileMsg.set({ text: this.i18n.t('account.nameRequired'), ok: false });
      return;
    }
    try {
      this.auth.setUser(await firstValueFrom(this.http.put<User>('/api/account', this.profile.getRawValue())));
      this.profileMsg.set({ text: this.i18n.t('account.saved'), ok: true });
    } catch {
      this.profileMsg.set({ text: this.i18n.t('account.saveError'), ok: false });
    }
  }

  protected async savePassword(): Promise<void> {
    if (this.password.invalid) {
      this.passwordMsg.set({ text: this.i18n.t('account.passwordInvalid'), ok: false });
      return;
    }
    try {
      await firstValueFrom(this.http.put('/api/account/password', this.password.getRawValue()));
      this.password.reset();
      this.passwordMsg.set({ text: this.i18n.t('account.passwordUpdated'), ok: true });
    } catch {
      this.passwordMsg.set({ text: this.i18n.t('account.passwordError'), ok: false });
    }
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl(this.locale.url('home'));
  }
}
