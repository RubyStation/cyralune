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

## Netlify Blobs SDK integration

`lib/netlify-budget-storage.mjs` now binds the ledger to the official
`@netlify/blobs` SDK using the single site-wide store `zentra-budget`.
Runtime storage uses Netlify's own function context; the local operator tool
uses the authorized operator's existing Netlify credentials from the process
environment, not arguments, browser input, or source. The private tool
`operator-budget.mjs` supports only status and explicit initialization.
It reports numeric totals or a generic storage error; it never reports
credentials, and does not read Claude credentials. No HTTP route is added.

Run the SDK tests using Node 22.12 or later:

```sh
npm ci --prefix netlify-backend --ignore-scripts
node --test netlify-backend/tests/*.test.mjs
node --test ai-dev/*.test.mjs
```

The SDK tests exercise the installed SDK's real HTTP protocol and conditional
headers with an isolated fetch fixture; no requests leave the machine.
All 60 original and 3 new SDK tests pass. Actual site storage is not yet
provisioned or tested. An authorized operator can use their existing private
Netlify environment configuration and the local status/initialize utility
to verify and initialize the correct site after review. Do not provide
Netlify access tokens in chat, command arguments, screenshots or GitHub.
The operator should protect their environment and revoke obsolete tokens.

The runtime credential interface remains test-only, and no Claude key binding,
provider request, or real billing integration is enabled. No moderation or
authentication protections were removed. No live AI requests are allowed.

## Token-free budget bootstrap on Netlify

The optional local build plugin uses Netlify's own build-plugin Blobs
credentials. It does not need a personal access token or Claude API key.
An authorized operator can enable the single non-secret environment variable
`ZENTRA_INITIALIZE_BUDGET=1` in the production build context, run a reviewed
production deploy, check the deploy summary and the site's Blobs page, and
then remove the variable. The plugin is inert by default and on previews and
local builds. Existing ledger reservations are not reset. It verifies the
ledger readback and fails the opted-in build with a sanitized message if
storage is unavailable. Automated tests use isolated fixtures; actual
Netlify execution still requires verification. The build may consume Netlify
deployment credits; no AI requests are made. The previous exposed personal
access token is not required and should be revoked.

Run `node --test ai-dev/*.test.mjs netlify-backend/tests/*.test.mjs`
after installing the pinned backend dependencies. The suite has 69 tests.
No live model connection or public chat access is added.

## Correction: initialize on successful deployment, not during a build

Netlify build-plugin credentials can write only deploy-specific stores, which
would not preserve the site-wide budget across deployments. The old plugin is
no longer registered in `netlify.toml`; it is retained for reference only.
The new `budget-on-deploy` function subscribes to Netlify's signed
`deploySucceeded` event. It runs only when the explicit initialization flag
is set and Netlify reports a published, ready, production deploy for the
current site. It uses Netlify's own function storage credentials, initializes
the same site-wide ledger conditionally, and reads it back. No public chat
endpoint, user-controlled amount, secret, or paid request is exposed.
The operator must check the function logs and Blobs page after deployment,
then remove the initialization flag. A successful deployment alone does not
prove storage initialization succeeded. No actual cloud execution has been
verified; the 73 local tests cover the logic with fixtures.

## Durable supervised message delivery foundation

The existing independently authenticated review queue now optionally uses
`lib/review-store.mjs`, a separate site-wide Netlify Blobs store using
strong reads and conditional updates. This preserves message and approval
state across different function instances, stops concurrent changes from
bypassing review or capacity, and rejects corrupt/unavailable storage.
Only the originating approved user may see an independently released answer.
An approved reviewer can purge expired records; reporting removes raw text.

The storage is **not provisioned or exposed as a network endpoint**. The
queue accepts reviewer-staged answers only and retains the mock-mode guard.
It has no provider connector or real API credentials. Before any reviewed
release, the operator needs to configure real identity verification and
independent authorization, safe data retention/physical expiry sweeping,
report monitoring, provider eligibility and authorized network access,
effective moderation and actual model spending enforcement. Records are
stored in the separate queue only when explicitly initialized; expiry is
enforced on access, not a background erasure guarantee. Existing budget
storage and production functions are unchanged.

The full local suite has 78 tests, including five new storage/review tests.

## Supervised messaging integration

The internal Claude connector is now composed with the verified-role queue,
content gate, durable review store and budget ledger by
`lib/messaging-service.mjs`. The module provides separate user and reviewer
request handlers with strict action schemas, authenticated role separation,
separate HTTPS origins, bounded request bodies and sanitized responses.
A user submits a message and reads the released result; the reviewer approves
the input, generates a single provider draft, and independently approves or
rejects the output. The user cannot generate directly or supply a model, key,
upstream address, role, or reviewer decision. The browser message client
`nyx-static/zentra-reviewed-messages.mjs` handles pending/released states via
a trusted host-supplied authenticated transport. It is not wired into the
public mock page yet and contains no network destination.

The runtime composition uses the site-wide Netlify stores, without creating
or resetting them automatically. Both request handlers are intentionally
outside the published functions directory. No live endpoint or CORS policy
is enabled. Production still requires real independently verified identity
and audience enrollment, the real moderation classifier, separately
authorized operator access, review storage provisioning, monitored reporting
and retention, a reviewed hosting/transport configuration, pricing and
provider-side budget controls. The existing conservative $10 reservations
remain unchanged. Do not set a live credential until the deployment is
independently validated.

The full local test suite now passes 88 tests, including end-to-end fixture
delivery through the browser client, separate role enforcement and rejection
of malformed requests. No actual provider call is performed.

## Production access and safety validation

The runtime composition now wraps Firebase Admin Auth with a production-only
enrollment policy. It requires revocation-aware verification, verified email,
an independently assigned allowlist and unexpired enrollment on both the
signed token and the current account record. Reviewer membership is separate
and additionally requires independently documented adult reviewer eligibility,
a recent sign-in and a second factor. The claims are not proof of actual age:
the operator must independently verify enrollment before assigning access and
must not expose claim assignment or reviewer enrollment to visitors.

The runtime moderation contract requires a separately validated classifier
to make an explicit decision for every required safety/privacy category on
both input and output. Missing, uncertain, flagged, conflicting or unavailable
decisions are rejected. Local privacy protection also catches recognizable
Netlify token and bearer-token strings. Human input/output review and the
budget ledger remain required.

These checks are implemented and tested with synthetic identity and
moderation fixtures (94 tests total). A deployed Firebase Admin SDK,
independently approved enrollment and reviewer assignments, working
second-factor authentication, an evaluated real moderation service,
operational monitoring and deletion, and independent release approval are
still not configured. The runtime adapter does not create a public endpoint
or activate the Claude key. Review the provider's current youth-serving
application requirements and confirm the approved network and use case.

## Three-second send cooldown

The production messaging composition now enforces a three-second interval
per verified sender before invoking moderation or accepting a new prompt.
The short-lived, pseudonymous cooldown marker is updated atomically with
the existing review store, so refreshing the browser, deleting a message
or sending simultaneous requests from multiple instances does not bypass
the interval. A rejected attempt within the interval returns HTTP 429 with
a Retry-After header. Expired markers are pruned on access and by the
existing purge operation. No text or credential is stored in the marker.

This is a rate limit, not a replacement for independent enrollment,
moderation, human review, provider-side spending limits or the existing
budget ledger. No live endpoint or credential was activated. The full
local suite has 98 passing tests, including simultaneous send attempts,
message deletion, separate sender intervals and rejection before moderation.

## Account-free verified guest sessions

The production runtime now supports a separate opaque guest-session
credential instead of a visitor Firebase account. A trusted independent
verification service must confirm the human check, eligible age band,
required guardian consent for teens, intended site and a fresh one-time
assertion before a guest credential can be issued. Self-declared or
browser-provided flags cannot serve as verification.

The server-side guest storage uses strong reads and conditional writes.
It remembers the guest for up to seven days, or a shorter verified
eligibility period, and rejects reused assertions, expired and revoked
credentials. Only hashed credentials and assertion IDs with expiry times
are stored. No names, dates of birth, identity documents or profile
pictures are stored here. Expired markers are pruned on access. Guest
credentials cannot authenticate as reviewers. Existing cooldown,
privacy, moderation, budget and review protections remain intact.

The integration is deliberately not a deployed endpoint. A real vetted
age-assurance/human-check and consent verifier, independently authorized
reviewer and live moderation service still need to be configured and
validated. The operator must provision guest/review storage, arrange
revocation and retention procedures, and bind the private session to a
secure host transport (not a URL or locally stored bearer token). The
current public frontend remains a local preview. 103 local fixture
tests pass; no real verification or API request has occurred.
