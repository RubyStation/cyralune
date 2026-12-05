# Zentra: adult operator handoff

## Current status

The hosted app and loopback backend are local previews; they cannot call Claude. The 60 local tests cover development functionality and the new server-only supervised review workflow, not live provider compliance. The repo must not contain any provider credential.

## 1. Confirm the intended use and your responsibilities

The eligible adult operator should control the deployment, API account, billing, secret access and reviewer assignments. Before accepting requests from younger people, review Anthropic's [guidelines for organizations serving minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropics-models-guidelines-for-organizations-serving-minors) and [developer child-safety guidance](https://support.claude.com/en/articles/15591275-child-safety-guidance-for-developers). Verify eligibility, intended audience, applicable regulatory/privacy obligations and the permitted use of the service. Do not rely on an unadvertised site or a self-reported age as access control.

## 2. Verify production safeguards before enabling provider access

- Use an independently administered authentication system with verified user enrollment/age assurance and reviewer access. The existing Firebase boundary verifies tokens through an injected trusted Admin SDK, but the real SDK and verified enrollment have not been configured or integration-tested.
- Use effective input and output moderation, provider-recommended youth safety controls if available, a monitored reporting mechanism and incident escalation. The new supervised review queue is server-side logic for separate user and adult-reviewer roles, input and output approval, and reporting. It does not provide an HTTP service, operator UI, durable storage, automated moderation, or actual reviewer oversight. It expires items in memory on subsequent authorized operations; it is not a production retention or reporting system. A responsible operator must implement and validate those systems before a live release. Do not stream unreviewed outputs.
- Review data flow and consent, minimize retention and logging, implement deletion and clear notices about external processing. The existing browser guidance covers local simulation, not live-provider processing.
- Implement actual token/cost accounting, provider-side spending controls and durable distributed request limits. Confirm the budget rather than relying on synthetic costs, and avoid automatic replenishment if a hard prepaid budget is desired.
- Independently evaluate the deployed safeguards, verify access restrictions and failure handling, and document the release decision. Do not deploy or tunnel the existing loopback preview or weaken its mock-only guard.

## 3. Store the credential (adult operator only, after production review)

The selected backend is now Netlify, not Google Cloud Secret Manager. After the
production safeguards and a provider integration have been independently reviewed,
the operator should configure the credential privately using the
[Netlify runtime environment variable guidance](https://docs.netlify.com/build/functions/environment-variables/).
No real credential binding exists in this build. Do not add live secrets to this
readiness deployment or place them in source, browser storage, screenshots, logs
or chat. Rotate or revoke exposed secrets and review account access regularly.

See [Netlify backend control foundations](../netlify-backend/BACKEND-CONTROLS.md)
for the new budget, runtime configuration, privacy and moderation interfaces.
They have fixture tests but are not live integrations. All existing production
release requirements remain in effect.

## Code added

`supervised-review.mjs` is an unpublished, bounded, in-memory server-side workflow. It uses separate verified user and reviewer allowlists; validates states and privacy-sensitive patterns; withholds the answer until the reviewer separately approves the input and output; allows only the originating user to see the released answer; and tracks a category-only report for review. No provider calls, credential bindings, public endpoints, or paid requests are added. The 6 new tests use synthetic identity fixtures, not real Firebase accounts.

Run `node --test ai-dev/*.test.mjs` to verify the development suite. Do not interpret a passing suite as a production compliance certification.
