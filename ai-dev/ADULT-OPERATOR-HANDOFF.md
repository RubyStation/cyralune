# Zentra: adult operator handoff

## Current status

The hosted readiness app and loopback preview still cannot call Claude. The repository now includes a disabled, server-only Claude Haiku 5.5 draft connector and durable review storage. Neither is exposed as a public chat endpoint. The local tests use synthetic credentials and fixture responses; they do not establish live provider compliance. The repo must not contain any provider credential.

## 1. Confirm the intended use and your responsibilities

The eligible adult operator should control the deployment, API account, billing, secret access and reviewer assignments. Before accepting requests from younger people, review Anthropic's [guidelines for organizations serving minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropics-models-guidelines-for-organizations-serving-minors) and [developer child-safety guidance](https://support.claude.com/en/articles/15591275-child-safety-guidance-for-developers). Verify eligibility, intended audience, applicable regulatory/privacy obligations and the permitted use of the service. Do not rely on an unadvertised site or a self-reported age as access control.

## 2. Verify production safeguards before enabling provider access

- Use an independently administered authentication system with verified user enrollment/age assurance and reviewer access. The existing Firebase boundary verifies tokens through an injected trusted Admin SDK, but the real SDK and verified enrollment have not been configured or integration-tested.
- Use effective input and output moderation, provider-recommended youth safety controls if available, a monitored reporting mechanism and incident escalation. The new supervised review queue is server-side logic for separate user and adult-reviewer roles, input and output approval, and reporting. It supports durable atomic storage, but does not yet provide an HTTP service, operator UI, real classifier, or actual reviewer oversight. Expiry occurs on authorized operations; a production operator must arrange periodic deletion and monitored reporting. A responsible operator must implement and validate those systems before a live release. Do not stream unreviewed outputs.
- Review data flow and consent, minimize retention and logging, implement deletion and clear notices about external processing. The existing browser guidance covers local simulation, not live-provider processing.
- Implement actual token/cost accounting, provider-side spending controls and durable distributed request limits. Confirm the budget rather than relying on synthetic costs, and avoid automatic replenishment if a hard prepaid budget is desired.
- Independently evaluate the deployed safeguards, verify access restrictions and failure handling, and document the release decision. Do not deploy or tunnel the existing loopback preview or weaken its mock-only guard.

## 3. Store the credential (adult operator only, after production review)

The selected backend is now Netlify, not Google Cloud Secret Manager. After the
production safeguards and a provider integration have been independently reviewed,
the operator should configure the credential privately using the
[Netlify runtime environment variable guidance](https://docs.netlify.com/build/functions/environment-variables/).
The internal connector reads a private runtime credential only after a verified reviewer and input gate authorize a request. It is not wired into the deployed functions. Do not add live secrets to this
readiness deployment or place them in source, browser storage, screenshots, logs
or chat. Rotate or revoke exposed secrets and review account access regularly.

See [Netlify backend control foundations](../netlify-backend/BACKEND-CONTROLS.md)
for the new budget, runtime configuration, privacy and moderation interfaces.
They have fixture tests and have not been verified against a live provider. All existing production
release requirements remain in effect.

## Internal connector and remaining rollout requirements

The internal adapter is `netlify-backend/lib/claude-draft.mjs`. It constructs the documented Messages request for Haiku 5.5 with no tools, streaming, or retry. A durable queue claim prevents duplicate generation for the same input; the input and output gates require an independently validated classifier. Only a verified reviewer can initiate generation, and the reply remains pending until a separate reviewer decision. The original user can then obtain the released reply through the review workflow.

For the initial supervised pilot, the existing lifetime ledger conservatively reserves the model's maximum context at the higher published rate, plus a 512-token output allowance and region surcharge margin. This reserves about $0.55 per attempted provider call, not the amount actually billed. With an untouched $10 ledger, at most 18 attempts can be made; ambiguous and failed calls are never automatically refunded. A useful larger rollout needs independently verified usage reconciliation and provider-side spending controls. Recheck [the provider's prices](https://platform.claude.com/docs/en/about-claude/pricing) before use.

Before any actual request, the operator must provision and validate real identity/age assurance, durable review storage, a real classifier, reporting and retention processes, provider account limits, and an authorized private operator interface. The default deployment remains readiness-only. No provider secret belongs in that deployment yet.

Run `node --test ai-dev/*.test.mjs netlify-backend/tests/*.test.mjs`. Passing tests do not constitute production compliance certification.

## Messaging integration status

The new internal messaging service binds the Claude draft connector to the
durable review workflow and includes separate user/reviewer transport
handlers. The browser-side message client understands pending and released
responses, but is not activated in the public Zentra page. Production
authentication, verified enrollment, real moderation, private operator
access and deployment configuration remain outstanding; the service is not
a deployed chat endpoint. See the messaging integration section in
[Netlify backend controls](../netlify-backend/BACKEND-CONTROLS.md).

## Production access checks

The production runtime now validates current Firebase user records and
independently assigned enrollment, requires a fresh second-factor sign-in
for reviewers, and validates complete safety decisions before a provider
draft can be shown. No real identity or moderation service was configured.
The operator must validate enrollment, review processes and provider
requirements before live activation; tests use synthetic dependencies only.

## Account-free guest access

The internal production messaging composition now takes independently
verified guest sessions rather than visitor accounts. Guest credentials
are temporary, non-profile identifiers. The operator must select and
validate a real privacy-preserving age-assurance and consent verifier,
human check, secure session transport, expiry/revocation procedures and
remaining safeguards before connecting the live Claude credential.
The code is not a released verification service or production approval.
