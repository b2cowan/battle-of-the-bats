import type Stripe from 'stripe';

/**
 * WHAT our Stripe customer portal offers (Plans & pricing Stage 0, Part 3, S8; owner sequence ruling (1), 2026-10-31:
 * "portal settings live in our code"). lib/stripe-portal-config.ts finds or creates the configuration from this; the
 * audit (scripts/audit-stripe-billing.mjs) asserts against the same constants. No runtime imports, so the audit loads it
 * under plain node.
 *
 *   · payment method update, invoice history: the two jobs the billing page sends people there for.
 *   · customer update (name, email, tax ID): tax ID stays editable for the GST/HST plan's Stage 2. NOT the address
 *     (owner ruling 2026-11-04, GST/HST Stage 1 Part 3): the billing address changes only in our own Plan & billing
 *     window, which holds the rules Stripe's page cannot (the US declaration, no PO Box) and can tell the buyer when an
 *     address is refused. Our saves copy it onto the Stripe customer, so Stripe never holds an address we refused.
 *   · cancel AT PERIOD END, no proration: the owner's ruling. The subscription runs to its renewal date and the
 *     webhook's `customer.subscription.deleted` arm ends the plan then (retention for a club, Coaches Portal retention).
 *   · NO plan switching: plan moves are the app's own. Pause is not a portal feature Stripe offers in this API version,
 *     so it is off by omission; the audit still checks it.
 *
 * ⚠ CHANGING ANY OF THIS = BUMP `PORTAL_CONFIG_VERSION`. A new version creates a new configuration and deactivates the old
 * one; a configuration is never edited in place, so Stripe's own history shows what customers were offered when.
 */

export const PORTAL_CONFIG_KEY = 'fieldlogichq_portal_version';
export const PORTAL_CONFIG_VERSION = '2';

export const PORTAL_FEATURES: Stripe.BillingPortal.ConfigurationCreateParams['features'] = {
  customer_update: { enabled: true, allowed_updates: ['name', 'email', 'tax_id'] },
  invoice_history: { enabled: true },
  payment_method_update: { enabled: true },
  subscription_cancel: { enabled: true, mode: 'at_period_end', proration_behavior: 'none' },
  subscription_update: { enabled: false },
};

/** Ours, by the metadata key; the value says which version. Null for any configuration we did not make. */
export function portalConfigVersion(config: { metadata?: Record<string, string> | null }): string | null {
  return config.metadata?.[PORTAL_CONFIG_KEY] ?? null;
}

/**
 * THE PAYER'S STRIPE PAGE (Close my account S3-6, ask 1 ruled 2026-12-14). A person paying for a coach team they no longer own
 * opens Stripe from Account › Plans you pay for: invoices, the card and the billing name only. No cancel (Stop renewing is the
 * app's own button, which tells the owners) and so no Renew either: a renewal at Stripe would count as the payer keeping a plan
 * this page deliberately does not offer to keep.
 *
 * Its OWN metadata key, never PORTAL_CONFIG_KEY: lib/stripe-portal-config.ts switches off every configuration under that key
 * whose version is not the current one, so a payer configuration under it would be switched off by the next owner portal open.
 * Same rule as above: changing any of this = bump `PAYER_PORTAL_CONFIG_VERSION`.
 */
export const PAYER_PORTAL_CONFIG_KEY = 'fieldlogichq_payer_portal_version';
export const PAYER_PORTAL_CONFIG_VERSION = '1';

export const PAYER_PORTAL_FEATURES: Stripe.BillingPortal.ConfigurationCreateParams['features'] = {
  customer_update: { enabled: true, allowed_updates: ['name', 'email', 'tax_id'] },
  invoice_history: { enabled: true },
  payment_method_update: { enabled: true },
  subscription_cancel: { enabled: false },
  subscription_update: { enabled: false },
};

/** The payer configuration's version, by its own key; null for any other configuration. */
export function payerPortalConfigVersion(config: { metadata?: Record<string, string> | null }): string | null {
  return config.metadata?.[PAYER_PORTAL_CONFIG_KEY] ?? null;
}
