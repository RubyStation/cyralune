# Netlify backend control foundations

These server-only libraries are not routes and do not activate live AI.
The public readiness probe and Firebase frontend remain unchanged.

- `lib/runtime-config.mjs` checks an inert test credential via a runtime-only
  environment reader. No real key is accepted, returned, or configured.
  A reviewed future deployment must use Netlify-managed environment variables
  and ensure secrets never enter build output, browser code, or logs.
  See [Netlify runtime variables](https://docs.netlify.com/build/functions/environment-variables/).
- `lib/budget.mjs` implements a non-resetting, integer $10 maximum-reservation
  ledger designed for the Netlify Blobs conditional-write interface.
  Its strong reads and compare-and-set updates prevent competing requests from
  overspending the recorded ceiling. Missing or corrupt storage and exhausted
  conflict retries deny requests. Provision once, never from a visitor request;
  use one site-wide store, not a deploy-specific store.
  The adapter has only been tested against an in-memory contract fixture:
  actual Blobs provisioning and concurrency verification, authoritative provider
  pricing and bounded worst-case request charges, billing reconciliation, and
  provider-side spend controls are still required. Reservations are conservative
  and not released by this library. No real billing cap is configured.
  See [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/).
- `lib/content-gate.mjs` screens both inputs and complete answers for likely
  credentials and personal data before requesting a decision from a trusted
  classifier. It denies invalid, missing, failed and timed-out classifications.
  It does not write prompts or answers to storage or logs. Pattern matching is
  incomplete and may produce false positives; the classifier remains an injected
  interface tested with fixtures, not an implemented moderation service. Both
  directions must be integrated and validated before release. Don't stream
  unreviewed answers or accept browser-provided moderation decisions.

Run `node --test ai-dev/*.test.mjs` (60 tests including 8 added).

The independently administered access, age-appropriate safety, monitoring,
privacy, provider eligibility, and authorized network requirements in
[the operator handoff](../ai-dev/ADULT-OPERATOR-HANDOFF.md) still apply.
The operator must review these and approve a controlled release before any
provider credential or paid access is activated. No API credits were used.
