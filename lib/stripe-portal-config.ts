import type Stripe from 'stripe';
import { stripeEnvironment } from './stripe-mode';
import {
  PAYER_PORTAL_CONFIG_KEY, PAYER_PORTAL_CONFIG_VERSION, PAYER_PORTAL_FEATURES, PORTAL_CONFIG_KEY, PORTAL_CONFIG_VERSION, PORTAL_FEATURES,
  payerPortalConfigVersion, portalConfigVersion,
} from './stripe-portal-settings';

/**
 * Our own Stripe customer-portal configuration, found or created (Plans & pricing Stage 0, Part 3, S8). The portal route
 * passes it on every session, so a toggle in Stripe's dashboard can no longer change what a customer may do there. What
 * it offers, and the version rule, live in lib/stripe-portal-settings.ts.
 *
 * The first portal opened in a mode creates that mode's configuration: in LIVE mode, the first live portal open writes it
 * to the live Stripe account.
 */

type PortalStripe = {
  billingPortal: {
    configurations: {
      list(params: Stripe.BillingPortal.ConfigurationListParams): AsyncIterable<Stripe.BillingPortal.Configuration>;
      create(params: Stripe.BillingPortal.ConfigurationCreateParams): Promise<Stripe.BillingPortal.Configuration>;
      update(id: string, params: Stripe.BillingPortal.ConfigurationUpdateParams): Promise<Stripe.BillingPortal.Configuration>;
    };
  };
};

// One lookup per mode for the life of the process; concurrent first opens share one.
const cache = new Map<string, Promise<string>>();

/** Forgets the cached ids (tests; a version bump in a running process is a deploy, which starts a new one anyway). */
export function resetPortalConfigurationCache() {
  cache.clear();
}

/** One of our configurations: its key, current version, features and name (the owners' portal, or the payer's, S3-6). */
type PortalSpec = {
  key: string;
  version: string;
  features: Stripe.BillingPortal.ConfigurationCreateParams['features'];
  name: string;
  versionOf: (config: { metadata?: Record<string, string> | null }) => string | null;
};

const OWNER_SPEC: PortalSpec = {
  key: PORTAL_CONFIG_KEY, version: PORTAL_CONFIG_VERSION, features: PORTAL_FEATURES,
  name: `FieldLogicHQ portal v${PORTAL_CONFIG_VERSION}`, versionOf: portalConfigVersion,
};
const PAYER_SPEC: PortalSpec = {
  key: PAYER_PORTAL_CONFIG_KEY, version: PAYER_PORTAL_CONFIG_VERSION, features: PAYER_PORTAL_FEATURES,
  name: `FieldLogicHQ payer portal v${PAYER_PORTAL_CONFIG_VERSION}`, versionOf: payerPortalConfigVersion,
};

async function findOrCreate(stripe: PortalStripe, spec: PortalSpec): Promise<string> {
  const ours: Stripe.BillingPortal.Configuration[] = [];
  for await (const config of stripe.billingPortal.configurations.list({ active: true, limit: 100 })) {
    if (spec.versionOf(config) !== null) ours.push(config);
  }

  const current = ours.find(c => spec.versionOf(c) === spec.version)
    ?? await stripe.billingPortal.configurations.create({
      name: spec.name,
      features: spec.features,
      metadata: { [spec.key]: spec.version },
    });

  // An older version of ours is switched off, never edited. A failure here costs nothing a customer sees: the session
  // names the current configuration explicitly. Only configurations under this spec's own key are touched.
  for (const old of ours.filter(c => spec.versionOf(c) !== spec.version)) {
    await stripe.billingPortal.configurations.update(old.id, { active: false })
      .catch(error => console.error(`[portal config] could not deactivate ${old.id}:`, error));
  }
  return current.id;
}

function cachedId(stripe: PortalStripe, spec: PortalSpec): Promise<string> {
  const slot = `${stripeEnvironment()}:${spec.key}`;
  let pending = cache.get(slot);
  if (!pending) {
    pending = findOrCreate(stripe, spec);
    cache.set(slot, pending);
    pending.catch(() => cache.delete(slot));
  }
  return pending;
}

/**
 * The id of our portal configuration in the current Stripe mode, created when it does not exist yet. Throws when Stripe
 * cannot be asked or refuses: the portal route then answers "not configured" and NEVER falls back to the dashboard default
 * (that fallback is what this replaces).
 */
export function ourPortalConfigurationId(stripe: PortalStripe): Promise<string> {
  return cachedId(stripe, OWNER_SPEC);
}

/**
 * The payer's configuration (S3-6, lib/stripe-portal-settings.ts `PAYER_PORTAL_FEATURES`): invoices, card and billing name,
 * no cancel and no plan buttons. Same find-or-create and the same no-fallback rule as the owners' one.
 */
export function ourPayerPortalConfigurationId(stripe: PortalStripe): Promise<string> {
  return cachedId(stripe, PAYER_SPEC);
}
