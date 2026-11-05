import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MareaSectionHeading } from '../../marea-design-system/components/foundation/marea-section-heading';
import { MareaStatusBadge } from '../../marea-design-system/components/foundation/marea-status-badge';
import type { MareaLocale } from '../../marea-design-system/core/types';
import {
  INVOICE_BLOCKER_KEYS,
  INVOICE_REFUSAL_LABEL_KEYS,
  INVOICE_TRIGGER_LABEL_KEYS,
  OUTCOME_LABEL_KEYS,
  PAYMENTS_LABELS,
  PAYMENTS_LIMITATION_KEYS,
  PAYMENTS_NOTICE_KEYS,
  PAYMENT_REFUSAL_LABEL_KEYS,
  PAYMENT_STATE_ROLE_KEYS,
  PAYMENT_TRIGGER_LABEL_KEYS,
  SUBSCRIPTION_REFUSAL_LABEL_KEYS,
  SUBSCRIPTION_STATE_ROLE_KEYS,
  SUBSCRIPTION_TRIGGER_LABEL_KEYS,
  WEBHOOK_ORDER_LABEL_KEYS,
  type PaymentsLabelKey,
} from '../content/payments';
import { PAYMENTS_EXTERNAL_GATES } from '../models/payments-identity';
import {
  ACCOUNTING_STATES,
  BILLING_MODES,
  CHECKOUT_FACTS,
  CHECKOUT_REFUSAL_CODES,
  CLIENT_AMOUNT_IGNORED,
  GRANT_BASIS,
  GRANT_STATES,
  INVOICE_FACTS,
  INVOICE_REFUSAL_CODES,
  INVOICE_TRANSITIONS,
  MONEY_FACTS,
  MONEY_REFUSAL_CODES,
  PAYMENT_FACTS,
  PAYMENT_REFUSAL_CODES,
  PAYMENT_STATES,
  PAYMENT_TRANSITIONS,
  PLAN_LIFECYCLE_STATES,
  PREVIEW_ADAPTER_PROBES,
  PREVIEW_CLIENT_CONFIRMATION_CODE,
  PREVIEW_ELIGIBILITY,
  PREVIEW_FORGED_EVENT_CODE,
  PREVIEW_INVOICE_STATES,
  PREVIEW_SOURCES,
  PREVIEW_SUBSCRIPTION_STATES,
  PREVIEW_TEST_TARGETS,
  PREVIEW_UNKNOWN_TARGET_CODE,
  PREVIEW_UNREACHABLE_REAL_SUBSCRIPTION_STATES,
  PREVIEW_WEBHOOK_ORDER,
  PREVIEW_WEBHOOK_OUTCOMES,
  PREVIEW_ZERO_COUNTERS,
  READINESS_EVALUATION_VERSION,
  SUBSCRIPTION_FACTS,
  SUBSCRIPTION_REFUSAL_CODES,
  SUBSCRIPTION_TRANSITIONS,
  TEST_ADAPTER_FACTS,
  TESTONLY_PREFIX,
  WEBHOOK_FACTS,
} from '../transaction-preview/preview-facts';

/**
 * MC-26 internal transaction preview.
 *
 * One component tree serves both locales; every rendered sentence comes from the
 * content contract, and every state, transition and refusal code is read from
 * the transaction domain. The component owns no commercial state, performs no
 * I/O and exposes no control that could create an order, capture a payment,
 * issue an invoice or activate a subscription.
 *
 * Accessibility: `marea-section-heading` owns the single h2, every table has a
 * caption and scoped headers, wide matrices scroll inside labelled focusable
 * regions so 320px never overflows the document, and status text never depends
 * on colour alone (every badge carries a label).
 */
@Component({
  selector: 'marea-catalog-payments-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MareaSectionHeading, MareaStatusBadge],
  template: `
    <section class="payments" data-mc26-payments [attr.aria-label]="t('heading')">
      <marea-section-heading [heading]="t('heading')" [kicker]="t('kicker')" [level]="2" />
      <p class="lede">{{ t('intro') }}</p>

      <div class="limits" role="region" [attr.aria-label]="t('limitsHeading')">
        <h3>{{ t('limitsHeading') }}</h3>
        <ul>
          @for (key of noticeKeys; track key) {
            <li>{{ t(key) }}</li>
          }
        </ul>
      </div>

      <section class="panel" aria-labelledby="mc26-eligibility-h">
        <h3 id="mc26-eligibility-h">{{ t('eligibilityHeading') }}</h3>
        <p class="help">{{ t('eligibilityIntro') }}</p>
        <p class="verdict">
          <span
            marea-status-badge
            tone="critical"
            [label]="t('eligibilityVerdict')"
            data-mc26-eligibility-verdict="NOT_ELIGIBLE"
          ></span>
          <span>{{ t('eligibilityExplanation') }}</span>
        </p>

        <dl class="facts-list">
          <dt>{{ t('factCatalogueTargets') }}</dt>
          <dd data-mc26-catalogue-targets>{{ eligibility().length }}</dd>
          <dt>{{ t('factEligibleTargets') }}</dt>
          <dd data-mc26-eligible-targets>{{ eligibleCount() }}</dd>
          <dt>{{ t('factReadinessVersion') }}</dt>
          <dd data-mc26-readiness-version>{{ readinessVersion }}</dd>
          <dt>{{ t('factRefusalCodeList') }}</dt>
          <dd>
            @for (code of checkoutRefusalCodes; track code) {
              <code class="chip">{{ code }}</code>
            }
          </dd>
        </dl>

        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionEligibility')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionEligibility')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colTarget') }}</th>
                <th scope="col">{{ t('colKind') }}</th>
                <th scope="col">{{ t('colFamily') }}</th>
                <th scope="col">{{ t('colEligible') }}</th>
                <th scope="col">{{ t('colCode') }}</th>
                <th scope="col">{{ t('colReasons') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of eligibility(); track row.targetId) {
                <tr
                  [attr.data-mc26-target]="row.targetId"
                  [attr.data-mc26-kind]="row.kind"
                  [attr.data-mc26-eligible]="row.eligible ? 'true' : 'false'"
                  [attr.data-mc26-code]="row.code"
                >
                  <th scope="row">{{ row.targetId }}</th>
                  <td>{{ row.kind === 'EDITION' ? t('kindEdition') : t('kindBundle') }}</td>
                  <td>{{ row.familyId ?? t('eligibilityFamilyNone') }}</td>
                  <td>
                    <span marea-status-badge tone="critical" [label]="t('eligibilityNo')"></span>
                  </td>
                  <td>
                    <code class="chip">{{ row.code }}</code>
                  </td>
                  <td>
                    @for (reason of row.refusalCodes; track $index) {
                      <code class="chip" data-mc26-reason>{{ reason }}</code>
                    } @empty {
                      <span class="muted">{{ t('eligibilityNoReasons') }}</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel" aria-labelledby="mc26-test-h">
        <h3 id="mc26-test-h">{{ t('testNamespaceHeading') }}</h3>
        <p class="help">{{ t('testNamespaceIntro') }}</p>
        <dl class="facts-list">
          <dt>{{ t('testTargetCount') }}</dt>
          <dd data-mc26-test-target-count>{{ testTargets().length }}</dd>
          <dt>{{ t('realOrdersCreatable') }}</dt>
          <dd>{{ checkoutFacts.realOrdersCreatable ? t('yes') : t('realOrdersNo') }}</dd>
          <dt>{{ t('testNotProduct') }}</dt>
          <dd>
            <code class="chip">{{ testOnlyPrefix }}</code>
          </dd>
        </dl>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionTestNamespace')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionTestNamespace')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colTargetId') }}</th>
                <th scope="col">{{ t('colTestContext') }}</th>
                <th scope="col">{{ t('colProductionContext') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of testTargets(); track row.targetId) {
                <tr
                  [attr.data-mc26-test-target]="row.targetId"
                  [attr.data-mc26-test-eligible]="row.eligibleInTest ? 'true' : 'false'"
                >
                  <th scope="row">{{ row.targetId }}</th>
                  <td>{{ t('testEligible') }}</td>
                  <td>
                    <code class="chip">{{ row.productionContextCode }}</code>
                  </td>
                </tr>
              }
              <tr data-mc26-unknown-target>
                <th scope="row">{{ t('unknownTargetValue') }}</th>
                <td>{{ t('unknownTargetResult') }}</td>
                <td>
                  <code class="chip">{{ unknownTargetCode }}</code>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel" aria-labelledby="mc26-adapter-h">
        <h3 id="mc26-adapter-h">{{ t('adapterHeading') }}</h3>
        <p class="help">{{ t('adapterIntro') }}</p>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionAdapter')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionAdapter')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colSelection') }}</th>
                <th scope="col">{{ t('colContext') }}</th>
                <th scope="col">{{ t('colAdapterResult') }}</th>
                <th scope="col">{{ t('colAdapterCode') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (probe of adapterProbes(); track probe.selection + probe.context) {
                <tr
                  [attr.data-mc26-adapter-selection]="probe.selection"
                  [attr.data-mc26-adapter-context]="probe.context"
                >
                  <th scope="row">
                    {{
                      probe.selection === 'HOSTED' ? t('selectionHosted') : t('selectionOffline')
                    }}
                  </th>
                  <td>
                    {{ probe.context === 'TEST' ? t('contextTest') : t('contextProduction') }}
                  </td>
                  <td>
                    <span
                      marea-status-badge
                      [tone]="probe.selected ? 'safe' : 'critical'"
                      [label]="probe.selected ? t('adapterSelected') : t('adapterRefused')"
                    ></span>
                  </td>
                  <td>
                    <code class="chip">{{ probe.adapterId ?? probe.code }}</code>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <h4>{{ t('adapterFactsHeading') }}</h4>
        <dl class="facts-list">
          <dt>{{ t('factAdapterId') }}</dt>
          <dd>{{ adapterFacts.adapterId }}</dd>
          <dt>{{ t('factAdapterNetwork') }}</dt>
          <dd>{{ t('adapterNoNetwork') }}</dd>
          <dt>{{ t('factAdapterNetworkCalls') }}</dt>
          <dd>{{ adapterFacts.networkCallsMade }}</dd>
          <dt>{{ t('factAdapterProduction') }}</dt>
          <dd>{{ adapterFacts.selectableInProduction ? t('yes') : t('adapterProductionNo') }}</dd>
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-money-h">
        <h3 id="mc26-money-h">{{ t('moneyHeading') }}</h3>
        <p class="help">{{ t('moneyIntro') }}</p>
        <dl class="facts-list">
          <dt>{{ t('factMoneyRepresentation') }}</dt>
          <dd>{{ moneyFacts.representation }}</dd>
          <dt>{{ t('factMoneyCurrency') }}</dt>
          <dd>{{ moneyFacts.explicitCurrencyRequired ? t('yes') : t('no') }}</dd>
          <dt>{{ t('factMoneyFloat') }}</dt>
          <dd>{{ moneyFacts.floatingPointForPersistence ? t('yes') : t('no') }}</dd>
          <dt>{{ t('clientAmountIgnored') }}</dt>
          <dd>
            <code class="chip">{{ clientAmountIgnored }}</code>
          </dd>
          <dt>{{ t('moneyCodesHeading') }}</dt>
          <dd>
            @for (code of moneyRefusalCodes; track code) {
              <code class="chip">{{ code }}</code>
            }
          </dd>
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-payment-h">
        <h3 id="mc26-payment-h">{{ t('paymentHeading') }}</h3>
        <p class="help">{{ t('paymentIntro') }}</p>

        <h4>{{ t('paymentStatesHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionPaymentStates')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionPaymentStates')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colPaymentState') }}</th>
                <th scope="col">{{ t('colPaymentStateRole') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of paymentStateRows(); track row.state) {
                <tr [attr.data-mc26-payment-state]="row.state">
                  <th scope="row">
                    <code class="chip">{{ row.state }}</code>
                  </th>
                  <td>{{ t(row.roleKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('paymentTransitionsHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionPaymentTransitions')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionPaymentTransitions')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colFrom') }}</th>
                <th scope="col">{{ t('colTo') }}</th>
                <th scope="col">{{ t('colTrigger') }}</th>
                <th scope="col">{{ t('colVerifiedEvent') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of paymentTransitionRows(); track $index) {
                <tr
                  data-mc26-transition
                  [attr.data-from]="row.from"
                  [attr.data-to]="row.to"
                  [attr.data-trigger]="row.trigger"
                  data-permitted="true"
                >
                  <td>
                    <code class="chip">{{ row.from }}</code>
                  </td>
                  <td>
                    <code class="chip">{{ row.to }}</code>
                  </td>
                  <td>{{ t(row.triggerKey) }}</td>
                  <td>{{ row.verified ? t('verifiedRequired') : t('verifiedNotRequired') }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('paymentInvariantsHeading') }}</h4>
        <ul>
          <li>{{ t('invCapturedOnly') }}</li>
          <li>{{ t('invRefundedTerminal') }}</li>
          <li>{{ t('invFrozen') }}</li>
        </ul>

        <h4>{{ t('paymentGuardsHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionPaymentRefusals')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionPaymentRefusals')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colCode') }}</th>
                <th scope="col">{{ t('colGuardMeaning') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of paymentRefusalRows(); track row.code) {
                <tr data-mc26-payment-refusal [attr.data-code]="row.code" data-refused="true">
                  <th scope="row">
                    <code class="chip">{{ row.code }}</code>
                  </th>
                  <td>{{ t(row.labelKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="note" data-mc26-no-client-confirmation>{{ t('paymentNoClientConfirm') }}</p>
        <p class="note" data-mc26-forged-event-refusal>
          {{ t('provenanceProbeLabel') }}
          <code class="chip" data-mc26-forged-event-code>{{ forgedEventCode }}</code>
          <code class="chip" data-mc26-client-confirmation-code>{{ clientConfirmationCode }}</code>
        </p>

        <h4>{{ t('paymentFactsHeading') }}</h4>
        <dl class="facts-list">
          <dt>{{ t('factPaymentStates') }}</dt>
          <dd>{{ paymentFacts.stateCount }}</dd>
          <dt>{{ t('factPaymentTransitions') }}</dt>
          <dd>{{ paymentFacts.transitionCount }}</dd>
          <dt>{{ t('factPaymentConfirmed') }}</dt>
          <dd>
            @for (state of paymentFacts.confirmedStates; track state) {
              <code class="chip">{{ state }}</code>
            }
          </dd>
          <dt>{{ t('factPaymentTerminal') }}</dt>
          <dd>
            @for (state of paymentFacts.terminalStates; track state) {
              <code class="chip">{{ state }}</code>
            }
          </dd>
          <dt>{{ t('factPaymentReconciliation') }}</dt>
          <dd>
            <code class="chip">{{ paymentFacts.reconciliationState }}</code>
          </dd>
          <dt>{{ t('factPaymentImmutable') }}</dt>
          <dd>{{ paymentFacts.immutableRecords ? t('yes') : t('no') }}</dd>
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-webhook-h">
        <h3 id="mc26-webhook-h">{{ t('webhookHeading') }}</h3>
        <p class="help">{{ t('webhookIntro') }}</p>

        <h4>{{ t('webhookOutcomesHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionWebhookOutcomes')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionWebhookOutcomes')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colOutcome') }}</th>
                <th scope="col">{{ t('colOutcomeKind') }}</th>
                <th scope="col">{{ t('colOutcomeCodes') }}</th>
                <th scope="col">{{ t('colPaymentStateRole') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of webhookOutcomeRows(); track row.outcome) {
                <tr
                  [attr.data-mc26-webhook-outcome]="row.outcome"
                  [attr.data-mc26-webhook-kind]="row.kind"
                >
                  <th scope="row">
                    <code class="chip">{{ row.outcome }}</code>
                  </th>
                  <td>
                    {{
                      row.kind === 'WEBHOOK'
                        ? t('webhookScopeVerification')
                        : t('webhookScopeReconciliation')
                    }}
                  </td>
                  <td>
                    @for (code of row.codes; track $index) {
                      <code class="chip">{{ code }}</code>
                    } @empty {
                      <span class="muted">—</span>
                    }
                  </td>
                  <td>{{ t(row.meaningKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('webhookOrderHeading') }}</h4>
        <p class="help">{{ t('webhookOrderIntro') }}</p>
        <ol class="steps" data-mc26-webhook-order>
          @for (key of webhookOrderKeys; track key) {
            <li>{{ t(key) }}</li>
          }
        </ol>

        <h4>{{ t('webhookSignatureHeading') }}</h4>
        <p class="note" data-mc26-webhook-signature-warning>{{ t('webhookSignatureWarning') }}</p>
        <dl class="facts-list">
          <dt>{{ t('factSignatureAlgorithm') }}</dt>
          <dd>
            <code class="chip">{{ webhookFacts.signatureAlgorithm }}</code>
          </dd>
          <dt>{{ t('factSigningKeySecret') }}</dt>
          <dd>{{ webhookFacts.signingKeyIsSecret ? t('yes') : t('webhookSecretNo') }}</dd>
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-invoice-h">
        <h3 id="mc26-invoice-h">{{ t('invoiceHeading') }}</h3>
        <p class="help">{{ t('invoiceIntro') }}</p>

        <h4>{{ t('invoiceStatesHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionInvoiceStates')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionInvoiceStates')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colInvoiceState') }}</th>
                <th scope="col">{{ t('colReachable') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of invoiceStateRows(); track row.state) {
                <tr
                  [attr.data-mc26-invoice-state]="row.state"
                  [attr.data-mc26-reachable]="row.reachable ? 'true' : 'false'"
                >
                  <th scope="row">
                    <code class="chip">{{ row.state }}</code>
                  </th>
                  <td>
                    <span
                      marea-status-badge
                      [tone]="row.reachable ? 'info' : 'critical'"
                      [label]="row.reachable ? t('reachableYes') : t('reachableNo')"
                    ></span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('invoiceTransitionsHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionInvoiceTransitions')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionInvoiceTransitions')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colFrom') }}</th>
                <th scope="col">{{ t('colTo') }}</th>
                <th scope="col">{{ t('colInvoiceTrigger') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of invoiceTransitionRows(); track $index) {
                <tr
                  data-mc26-invoice-transition
                  [attr.data-from]="row.from"
                  [attr.data-to]="row.to"
                  data-permitted="true"
                >
                  <td>
                    <code class="chip">{{ row.from }}</code>
                  </td>
                  <td>
                    <code class="chip">{{ row.to }}</code>
                  </td>
                  <td>{{ t(row.triggerKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="note" data-mc26-invoice-ceiling>{{ t('invoiceCeiling') }}</p>

        <h4>{{ t('invoiceBlockedByHeading') }}</h4>
        <ul>
          @for (key of invoiceBlockerKeys; track key) {
            <li>{{ t(key) }}</li>
          }
        </ul>

        <h4>{{ t('invoiceRefusalsHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionInvoiceRefusals')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionInvoiceRefusals')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colCode') }}</th>
                <th scope="col">{{ t('colGuardMeaning') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of invoiceRefusalRows(); track row.code) {
                <tr data-mc26-invoice-refusal [attr.data-code]="row.code" data-refused="true">
                  <th scope="row">
                    <code class="chip">{{ row.code }}</code>
                  </th>
                  <td>{{ t(row.labelKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('accountingHeading') }}</h4>
        <p class="help">{{ t('accountingIntro') }}</p>
        <ul>
          @for (state of accountingStates; track state) {
            <li>
              <code class="chip">{{ state }}</code>
            </li>
          }
        </ul>

        <h4>{{ t('invoiceFactsHeading') }}</h4>
        <dl class="facts-list">
          <dt>{{ t('factInvoiceStates') }}</dt>
          <dd>{{ invoiceFacts.stateCount }}</dd>
          <dt>{{ t('factInvoiceCeiling') }}</dt>
          <dd>
            <code class="chip">{{ invoiceFacts.ceilingState }}</code>
          </dd>
          <dt>{{ t('factInvoiceLegallyIssued') }}</dt>
          <dd>{{ invoiceFacts.legallyIssuedReachable ? t('yes') : t('no') }}</dd>
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-subscription-h">
        <h3 id="mc26-subscription-h">{{ t('subscriptionHeading') }}</h3>
        <p class="help">{{ t('subscriptionIntro') }}</p>

        <h4>{{ t('subscriptionStatesHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionSubscriptionStates')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionSubscriptionStates')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colSubscriptionState') }}</th>
                <th scope="col">{{ t('colReachable') }}</th>
                <th scope="col">{{ t('colSubscriptionRole') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of subscriptionStateRows(); track row.state) {
                <tr
                  [attr.data-mc26-subscription-state]="row.state"
                  [attr.data-mc26-reachable]="row.reachable ? 'true' : 'false'"
                >
                  <th scope="row">
                    <code class="chip">{{ row.state }}</code>
                  </th>
                  <td>
                    <span
                      marea-status-badge
                      [tone]="row.reachable ? 'info' : 'critical'"
                      [label]="row.reachable ? t('reachableYes') : t('reachableNo')"
                    ></span>
                  </td>
                  <td>{{ t(row.roleKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('subscriptionTransitionsHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionSubscriptionTransitions')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionSubscriptionTransitions')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colFrom') }}</th>
                <th scope="col">{{ t('colTo') }}</th>
                <th scope="col">{{ t('colSubscriptionTrigger') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of subscriptionTransitionRows(); track $index) {
                <tr
                  data-mc26-subscription-transition
                  [attr.data-from]="row.from"
                  [attr.data-to]="row.to"
                  data-permitted="true"
                >
                  <td>
                    <code class="chip">{{ row.from }}</code>
                  </td>
                  <td>
                    <code class="chip">{{ row.to }}</code>
                  </td>
                  <td>{{ t(row.triggerKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <h4>{{ t('subscriptionUnreachableHeading') }}</h4>
        <p class="help">{{ t('subscriptionUnreachableIntro') }}</p>
        <ul data-mc26-subscription-unreachable>
          @for (state of unreachableSubscriptionStates; track state) {
            <li>
              <code class="chip">{{ state }}</code>
            </li>
          }
        </ul>

        <h4>{{ t('subscriptionInheritedHeading') }}</h4>
        <dl class="facts-list">
          <dt>{{ t('inheritedPlanLifecycle') }}</dt>
          <dd>
            @for (value of planLifecycleStates; track value) {
              <code class="chip">{{ value }}</code>
            }
          </dd>
          <dt>{{ t('inheritedBillingMode') }}</dt>
          <dd>
            @for (value of billingModes; track value) {
              <code class="chip">{{ value }}</code>
            }
          </dd>
          <dt>{{ t('inheritedGrantStates') }}</dt>
          <dd>
            @for (value of grantStates; track value) {
              <code class="chip">{{ value }}</code>
            }
          </dd>
          <dt>{{ t('inheritedGrantBasis') }}</dt>
          <dd>
            @for (value of grantBasis; track value) {
              <code class="chip">{{ value }}</code>
            }
          </dd>
        </dl>

        <h4>{{ t('subscriptionRefusalsHeading') }}</h4>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('tableCaptionSubscriptionRefusals')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('tableCaptionSubscriptionRefusals')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colCode') }}</th>
                <th scope="col">{{ t('colGuardMeaning') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (row of subscriptionRefusalRows(); track row.code) {
                <tr data-mc26-subscription-refusal [attr.data-code]="row.code" data-refused="true">
                  <th scope="row">
                    <code class="chip">{{ row.code }}</code>
                  </th>
                  <td>{{ t(row.labelKey) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="note" data-mc26-subscription-no-charge>{{ t('subscriptionNoCharge') }}</p>

        <h4>{{ t('subscriptionFactsHeading') }}</h4>
        <dl class="facts-list">
          <dt>{{ t('factSubscriptionCeiling') }}</dt>
          <dd>
            <code class="chip">{{ subscriptionFacts.ceilingState }}</code>
          </dd>
          <dt>{{ t('factBillingImplemented') }}</dt>
          <dd>{{ subscriptionFacts.billingImplemented ? t('yes') : t('no') }}</dd>
          <dt>{{ t('factCheckoutAuthorized') }}</dt>
          <dd>{{ subscriptionFacts.checkoutAuthorized ? t('yes') : t('no') }}</dd>
          <dt>{{ t('factSyntheticOnly') }}</dt>
          <dd>{{ subscriptionFacts.syntheticOnly ? t('yes') : t('no') }}</dd>
          <dt>{{ t('factRealSubscriptions') }}</dt>
          <dd>{{ subscriptionFacts.realSubscriptionsActivated }}</dd>
          <dt>{{ t('factRealEntitlements') }}</dt>
          <dd>{{ subscriptionFacts.realEntitlementsGranted }}</dd>
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-counters-h">
        <h3 id="mc26-counters-h">{{ t('countersHeading') }}</h3>
        <p class="help">{{ t('countersIntro') }}</p>
        <dl class="facts-list" data-mc26-counters>
          @for (counter of zeroCounters; track counter.counterId) {
            <dt>{{ t(counterLabelKey(counter.counterId)) }}</dt>
            <dd [attr.data-mc26-counter]="counter.counterId">{{ counter.value }}</dd>
          }
        </dl>
      </section>

      <section class="panel" aria-labelledby="mc26-gates-h">
        <h3 id="mc26-gates-h">{{ t('gatesHeading') }}</h3>
        <p class="help">{{ t('gatesIntro') }}</p>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('gatesHeading')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('gatesHeading')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colCode') }}</th>
                <th scope="col">{{ t('colOutcome') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (gate of externalGates; track gate.gateId) {
                <tr [attr.data-mc26-gate]="gate.gateId">
                  <th scope="row">{{ gate.gateId }}</th>
                  <td>
                    <code class="chip">{{ gate.value }}</code>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel" aria-labelledby="mc26-limits-h">
        <h3 id="mc26-limits-h">{{ t('limitationsHeading') }}</h3>
        <ul>
          @for (key of limitationKeys; track key) {
            <li>{{ t(key) }}</li>
          }
        </ul>
      </section>

      <section class="panel" aria-labelledby="mc26-provenance-h">
        <h3 id="mc26-provenance-h">{{ t('provenanceHeading') }}</h3>
        <p class="help">{{ t('provenanceIntro') }}</p>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          [attr.aria-label]="t('provenanceHeading')"
          data-mc26-table-region
        >
          <table class="matrix">
            <caption>
              {{
                t('provenanceHeading')
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t('colSourcePath') }}</th>
                <th scope="col">{{ t('colSourceRole') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (source of sources; track source.sourcePath) {
                <tr [attr.data-mc26-source]="source.sourcePath">
                  <th scope="row">
                    <code class="chip">{{ source.sourcePath }}</code>
                  </th>
                  <td>{{ t(sourceKey(source.roleKey)) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="note">{{ t('provenanceNoAuthority') }}</p>
      </section>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .payments {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--marea-space-5);
      max-inline-size: 76rem;
      margin-inline: auto;
      padding-inline: var(--marea-space-4);
    }
    .lede,
    .help,
    .muted,
    .note {
      font-family: var(--marea-font-body);
      font-size: var(--marea-type-body-size);
      line-height: var(--marea-type-body-line-height);
      color: var(--marea-text-secondary);
      margin: 0;
    }
    .help,
    .muted,
    .note {
      font-size: var(--marea-type-meta-size);
      line-height: var(--marea-type-meta-line-height);
    }
    .limits ul,
    .panel ul,
    .steps {
      margin: 0;
      padding-inline-start: var(--marea-space-5);
      display: grid;
      gap: var(--marea-space-2);
    }
    .limits li,
    .panel li,
    .steps li {
      font-family: var(--marea-font-body);
      font-size: var(--marea-type-body-size);
      line-height: var(--marea-type-body-line-height);
      color: var(--marea-text-secondary);
      overflow-wrap: anywhere;
    }
    .note {
      padding: var(--marea-space-3);
      border: var(--marea-border-width-hairline) solid var(--marea-border-strong);
      border-radius: var(--marea-radius-surface);
    }
    .panel {
      display: grid;
      gap: var(--marea-space-3);
      padding: var(--marea-space-4);
      border: var(--marea-border-width-hairline) solid var(--marea-border-strong);
      border-radius: var(--marea-radius-surface);
      min-inline-size: 0;
    }
    /* A wide matrix must not widen the document at 320px: it scrolls inside a
       labelled, keyboard-focusable region instead. */
    .table-scroll {
      max-inline-size: 100%;
      min-inline-size: 0;
      overflow-x: auto;
    }
    .table-scroll:focus-visible {
      outline: var(--marea-focus-width) var(--marea-focus-style) var(--marea-focus-ring);
      outline-offset: var(--marea-focus-inset);
    }
    h3,
    h4 {
      margin: 0;
      font-family: var(--marea-font-display);
      color: var(--marea-text-primary);
    }
    .verdict {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--marea-space-2);
      font-family: var(--marea-font-body);
      line-height: var(--marea-type-body-line-height);
      color: var(--marea-text-primary);
      margin: 0;
    }
    table.matrix {
      inline-size: 100%;
      min-inline-size: 44rem;
      border-collapse: collapse;
      font-family: var(--marea-font-body);
      font-size: var(--marea-type-meta-size);
      line-height: var(--marea-type-meta-line-height);
    }
    table.matrix caption {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    table.matrix th,
    table.matrix td {
      border-block-end: var(--marea-border-width-hairline) solid var(--marea-border-strong);
      padding: var(--marea-space-2);
      text-align: start;
      vertical-align: top;
      overflow-wrap: anywhere;
    }
    table.matrix thead th {
      color: var(--marea-text-primary);
      font-weight: 700;
    }
    table.matrix tbody th {
      font-weight: 700;
      color: var(--marea-text-primary);
    }
    table.matrix td {
      color: var(--marea-text-secondary);
    }
    code.chip {
      display: inline-block;
      margin: 0 var(--marea-space-1) var(--marea-space-1) 0;
      padding: 1px var(--marea-space-1);
      border-radius: var(--marea-radius-control);
      background: var(--marea-surface-raised);
      color: var(--marea-text-primary);
      font-family: var(--marea-font-mono, monospace);
      font-size: var(--marea-type-meta-size);
      overflow-wrap: anywhere;
    }
    dl.facts-list {
      display: grid;
      grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
      gap: var(--marea-space-2) var(--marea-space-4);
      margin: 0;
    }
    dt {
      font-family: var(--marea-font-body);
      font-weight: 700;
      color: var(--marea-text-primary);
    }
    dd {
      margin: 0;
      font-family: var(--marea-font-body);
      color: var(--marea-text-secondary);
      overflow-wrap: anywhere;
    }
    @media (max-width: 44rem) {
      dl.facts-list {
        grid-template-columns: minmax(0, 1fr);
      }
      dd {
        margin-block-end: var(--marea-space-2);
      }
    }
  `,
})
export class MareaCatalogPaymentsPreview {
  readonly locale = input<MareaLocale>('es');

  readonly noticeKeys = PAYMENTS_NOTICE_KEYS;
  readonly limitationKeys = PAYMENTS_LIMITATION_KEYS;
  readonly invoiceBlockerKeys = INVOICE_BLOCKER_KEYS;
  readonly webhookOrderKeys = WEBHOOK_ORDER_LABEL_KEYS;
  readonly readinessVersion = READINESS_EVALUATION_VERSION;
  readonly checkoutRefusalCodes = CHECKOUT_REFUSAL_CODES;
  readonly moneyRefusalCodes = MONEY_REFUSAL_CODES;
  readonly checkoutFacts = CHECKOUT_FACTS;
  readonly adapterFacts = TEST_ADAPTER_FACTS;
  readonly moneyFacts = MONEY_FACTS;
  readonly paymentFacts = PAYMENT_FACTS;
  readonly webhookFacts = WEBHOOK_FACTS;
  readonly invoiceFacts = INVOICE_FACTS;
  readonly subscriptionFacts = SUBSCRIPTION_FACTS;
  readonly zeroCounters = PREVIEW_ZERO_COUNTERS;
  readonly externalGates = PAYMENTS_EXTERNAL_GATES;
  readonly sources = PREVIEW_SOURCES;
  readonly unknownTargetCode = PREVIEW_UNKNOWN_TARGET_CODE;
  readonly forgedEventCode = PREVIEW_FORGED_EVENT_CODE;
  readonly clientConfirmationCode = PREVIEW_CLIENT_CONFIRMATION_CODE;
  readonly testOnlyPrefix = TESTONLY_PREFIX;
  readonly clientAmountIgnored = CLIENT_AMOUNT_IGNORED;
  readonly accountingStates = ACCOUNTING_STATES;
  readonly planLifecycleStates = PLAN_LIFECYCLE_STATES;
  readonly billingModes = BILLING_MODES;
  readonly grantStates = GRANT_STATES;
  readonly grantBasis = GRANT_BASIS;
  readonly unreachableSubscriptionStates = PREVIEW_UNREACHABLE_REAL_SUBSCRIPTION_STATES;

  readonly eligibility = computed(() => PREVIEW_ELIGIBILITY);
  readonly eligibleCount = computed(() => PREVIEW_ELIGIBILITY.filter((row) => row.eligible).length);
  readonly testTargets = computed(() => PREVIEW_TEST_TARGETS);
  readonly adapterProbes = computed(() => PREVIEW_ADAPTER_PROBES);

  readonly paymentStateRows = computed(() =>
    PAYMENT_STATES.map((state) => ({
      state,
      roleKey: PAYMENT_STATE_ROLE_KEYS[state] ?? 'eligibilityNoReasons',
    })),
  );

  readonly paymentTransitionRows = computed(() =>
    PAYMENT_TRANSITIONS.map((transition) => ({
      from: transition.from,
      to: transition.to,
      trigger: transition.trigger,
      triggerKey: PAYMENT_TRIGGER_LABEL_KEYS[transition.trigger] ?? 'eligibilityNoReasons',
      verified: transition.trigger.startsWith('PROVIDER_'),
    })),
  );

  readonly paymentRefusalRows = computed(() =>
    PAYMENT_REFUSAL_CODES.map((code) => ({
      code,
      labelKey: PAYMENT_REFUSAL_LABEL_KEYS[code] ?? 'eligibilityNoReasons',
    })),
  );

  readonly webhookOutcomeRows = computed(() =>
    PREVIEW_WEBHOOK_OUTCOMES.map((row) => ({
      outcome: row.outcome,
      kind: row.kind,
      codes: row.codes,
      meaningKey: OUTCOME_LABEL_KEYS[row.outcome] ?? 'eligibilityNoReasons',
    })),
  );

  readonly invoiceStateRows = computed(() => PREVIEW_INVOICE_STATES);

  readonly invoiceTransitionRows = computed(() =>
    INVOICE_TRANSITIONS.map((transition) => ({
      from: transition.from,
      to: transition.to,
      triggerKey: INVOICE_TRIGGER_LABEL_KEYS[transition.trigger] ?? 'eligibilityNoReasons',
    })),
  );

  readonly invoiceRefusalRows = computed(() =>
    INVOICE_REFUSAL_CODES.map((code) => ({
      code,
      labelKey: INVOICE_REFUSAL_LABEL_KEYS[code] ?? 'eligibilityNoReasons',
    })),
  );

  readonly subscriptionStateRows = computed(() =>
    PREVIEW_SUBSCRIPTION_STATES.map((row) => ({
      state: row.state,
      reachable: row.reachable,
      roleKey: SUBSCRIPTION_STATE_ROLE_KEYS[row.state] ?? 'eligibilityNoReasons',
    })),
  );

  readonly subscriptionTransitionRows = computed(() =>
    SUBSCRIPTION_TRANSITIONS.map((transition) => ({
      from: transition.from,
      to: transition.to,
      triggerKey: SUBSCRIPTION_TRIGGER_LABEL_KEYS[transition.trigger] ?? 'eligibilityNoReasons',
    })),
  );

  readonly subscriptionRefusalRows = computed(() =>
    SUBSCRIPTION_REFUSAL_CODES.map((code) => ({
      code,
      labelKey: SUBSCRIPTION_REFUSAL_LABEL_KEYS[code] ?? 'eligibilityNoReasons',
    })),
  );

  /** Typed accessor for the bilingual contract copy. */
  t(key: PaymentsLabelKey): string {
    return PAYMENTS_LABELS[key][this.locale()];
  }

  counterLabelKey(counterId: string): PaymentsLabelKey {
    switch (counterId) {
      case 'REAL_ORDERS_CREATED':
        return 'counterRealOrders';
      case 'REAL_PAYMENTS_CAPTURED':
        return 'counterRealPayments';
      case 'REAL_INVOICES_ISSUED':
        return 'counterRealInvoices';
      case 'REAL_SUBSCRIPTIONS_ACTIVATED':
        return 'counterRealSubscriptions';
      default:
        return 'countersHeading';
    }
  }

  sourceKey(roleKey: string): PaymentsLabelKey {
    switch (roleKey) {
      case 'sourceArchitecture':
        return 'sourceArchitecture';
      case 'sourceDomain':
        return 'sourceDomain';
      case 'sourceReadiness':
        return 'sourceReadiness';
      default:
        return 'sourceScope';
    }
  }
}
