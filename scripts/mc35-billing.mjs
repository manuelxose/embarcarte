// Synthetic MC-35 adapter over the MC-26 test-only subscription and invoice contracts.
import { register } from 'node:module';

register('./marea-landing-ts-loader.mjs', import.meta.url);
const { createTestSubscription, createEntitlementGrant, transitionSubscription } =
  await import('../src/app/marea-commerce/subscription.ts');
const { createInvoicePreview, advanceInvoice, postInvoice, reconcileInvoice } =
  await import('../src/app/marea-commerce/invoice.ts');

const PERIOD = 30 * 86400000;
const CONTRACT = 'mc26-test/1';

export function createMc35Billing(orgIds, now = Date.now) {
  const subscriptions = new Map();
  const grant = (orgId, plan) => {
    const record = createTestSubscription(`MC26-TESTONLY-${orgId}`, plan);
    return createEntitlementGrant(record, {
      basis: 'SYNTHETIC_TEST',
      synthetic: true,
      entitlementId: plan,
      scopeType: 'ORGANIZATION',
      scopeId: orgId,
    }).subscription;
  };
  for (const orgId of orgIds)
    subscriptions.set(orgId, {
      plan: 'SIM-DEMO',
      status: 'ACTIVE',
      periodEnd: now() + PERIOD,
      version: 0,
      contractVersion: CONTRACT,
      contract: grant(orgId, 'SIM-DEMO'),
      invoices: [],
      events: [],
    });
  const expired = (contract) => {
    const result = transitionSubscription(contract, 'EXPIRE');
    return result.ok
      ? { ...result.subscription, grant: { ...result.subscription.grant, state: 'EXPIRED' } }
      : contract;
  };
  const view = (sub) => {
    const contract =
      sub.periodEnd <= now() && sub.contract.state === 'TEST_ENTITLEMENT_GRANTED'
        ? expired(sub.contract)
        : sub.contract;
    const active =
      sub.status === 'ACTIVE' &&
      sub.periodEnd > now() &&
      contract.state === 'TEST_ENTITLEMENT_GRANTED' &&
      contract.grant?.state === 'ACTIVE';
    return {
      ...structuredClone(sub),
      contract: structuredClone(contract),
      entitlement: active ? 'ACTIVE' : 'INACTIVE',
      synthetic: true,
    };
  };
  return {
    read(orgId) {
      return view(subscriptions.get(orgId));
    },
    change(orgId, input) {
      if (!input || typeof input !== 'object' || Array.isArray(input))
        return { error: 'INVALID_EVENT' };
      if (
        Object.keys(input).some(
          (key) => !['eventId', 'type', 'version', 'plan', 'contractVersion'].includes(key),
        )
      )
        return { error: 'INVALID_EVENT' };
      const { eventId, type, version, plan, contractVersion } = input;
      const sub = subscriptions.get(orgId);
      if (typeof eventId !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(eventId))
        return { error: 'INVALID_EVENT' };
      if (sub.events.some((event) => event.id === eventId)) return { error: 'DUPLICATE_EVENT' };
      if (contractVersion !== undefined && contractVersion !== CONTRACT)
        return { error: 'INVALID_CONTRACT_VERSION' };
      if (version !== sub.version) return { error: 'VERSION_CONFLICT' };
      if (!['PAYMENT_SUCCESS', 'PAYMENT_FAILURE', 'CANCEL', 'CHANGE_PLAN'].includes(type))
        return { error: 'INVALID_EVENT' };
      if (type === 'CHANGE_PLAN' && !['SIM-DEMO', 'SIM-EXTENDED'].includes(plan))
        return { error: 'INVALID_PLAN' };
      if (sub.status === 'CANCELLED') return { error: 'INVALID_STATE' };
      if (type === 'CHANGE_PLAN' && (sub.status !== 'ACTIVE' || sub.periodEnd <= now()))
        return { error: 'INVALID_STATE' };
      if (
        sub.contract.synthetic !== true ||
        sub.contract.realSubscription !== false ||
        sub.contract.grant?.scopeType !== 'ORGANIZATION' ||
        sub.contract.grant.scopeId !== orgId ||
        !['TEST_ENTITLEMENT_GRANTED', 'TEST_ENTITLEMENT_EXPIRED'].includes(sub.contract.state)
      )
        return { error: 'CONTRADICTORY_BILLING_STATE' };
      if (type === 'PAYMENT_SUCCESS' || type === 'PAYMENT_FAILURE') {
        let pending = sub.invoices.findIndex((invoice) => invoice.status === 'SIMULATED_FAILED');
        if (pending < 0) {
          const invoiceId = `MC26-TESTONLY-INVOICE-${orgId}-${eventId}`;
          const preview = createInvoicePreview(invoiceId, { amountMinor: 0, currency: 'EUR' });
          const draft = advanceInvoice(preview, 'CREATE_DRAFT').invoice;
          const posted = postInvoice(draft).invoice;
          pending = sub.invoices.push({ ...posted, id: invoiceId, status: 'SIMULATED_FAILED' }) - 1;
        }
        if (type === 'PAYMENT_SUCCESS') {
          const result = reconcileInvoice(sub.invoices[pending], true);
          if (!result.ok) return { error: result.code };
          sub.invoices[pending] = { ...result.invoice, status: 'SIMULATED_PAID' };
        }
        sub.status = type === 'PAYMENT_SUCCESS' ? 'ACTIVE' : 'PAYMENT_FAILED';
        if (type === 'PAYMENT_SUCCESS') {
          sub.periodEnd = Math.max(now(), sub.periodEnd) + PERIOD;
          sub.contract = grant(orgId, sub.plan);
        } else sub.contract = expired(sub.contract);
      } else if (type === 'CANCEL') {
        if (sub.contract.state === 'TEST_ENTITLEMENT_GRANTED') {
          const result = transitionSubscription(sub.contract, 'REVOKE');
          if (!result.ok) return { error: result.code };
          sub.contract = {
            ...result.subscription,
            grant: { ...result.subscription.grant, state: 'REVOKED' },
          };
        }
        sub.status = 'CANCELLED';
      } else {
        sub.plan = plan;
        sub.contract = grant(orgId, plan);
      }
      sub.version++;
      sub.events.push({ id: eventId, type, at: now() });
      return { subscription: view(sub) };
    },
  };
}
