# Zentra: adult operator handoff

## Current status

The hosted app and loopback backend are local previews; they cannot call Claude. The 49 local tests cover development functionality and the new server-only supervised review workflow, not live provider compliance. The repo must not contain any provider credential.

## 1. Confirm the intended use and your responsibilities

The eligible adult operator should control the deployment, API account, billing, secret access and reviewer assignments. Before accepting requests from younger people, review Anthropic's [guidelines for organizations serving minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropics-models-guidelines-for-organizations-serving-minors) and [developer child-safety guidance](https://support.claude.com/en/articles/15591275-child-safety-guidance-for-developers). Verify eligibility, intended audience, applicable regulatory/privacy obligations and the permitted use of the service. Do not rely on an unadvertised site or a self-reported age as access control.

## 2. Verify production safeguards before enabling provider access

- Use an independently administered authentication system with verified user enrollment/age assurance and reviewer access. The existing Firebase boundary verifies tokens through an injected trusted Admin SDK, but the real SDK and verified enrollment have not been configured or integration-tested.
- Use effective input and output moderation, provider-recommended youth safety controls if available, a monitored reporting mechanism and incident escalation. The new supervised review queue is server-side logic for separate user and adult-reviewer roles, input and output approval, and reporting. It does not provide an HTTP service, operator UI, durable storage, automated moderation, or actual reviewer oversight. It expires items in memory on subsequent authorized operations; it is not a production retention or reporting system. A responsible operator must implement and validate those systems before a live release. Do not stream unreviewed outputs.
- Review data flow and consent, minimize retention and logging, implement deletion and clear notices about external processing. The existing browser guidance covers local simulation, not live-provider processing.
- Implement actual token/cost accounting, provider-side spending controls and durable distributed request limits. Confirm the budget rather than relying on synthetic costs, and avoid automatic replenishment if a hard prepaid budget is desired.
- Independently evaluate the deployed safeguards, verify access restrictions and failure handling, and document the release decision. Do not deploy or tunnel the existing loopback preview or weaken its mock-only guard.

## 3. Store the credential (adult operator only, after production review)

1. Sign in to the adult-controlled cloud project and open [Google Cloud Secret Manager](https://console.cloud.google.com/security/secret-manager).
2. Once the reviewed production function defines its secret binding, store the API credential under the exact name it expects. A potential name is `ZENTRA_CLAUDE_API_KEY`, but no such production binding exists in the current repository. Do not put a real credential in `ZENTRA_TEST_CREDENTIAL`.
3. Grant the individual production runtime service identity access to that secret only (Secret Accessor), not project-wide secret permissions. Keep the credential out of GitHub, browser code, browser storage, screenshots, logs and chat.
4. The operator should review the provider integration and validate that it uses the managed secret without exposing it, fails closed without a valid secret, enforces every release safeguard, and records only the necessary usage data. Keep live access disabled until the review and controlled integration tests succeed.
5. Rotate or revoke any exposed credential and regularly review access. If the operator is not ready, keep using the local preview; storing a key alone cannot connect Zentra.

Official storage references: [Firebase secret configuration](https://firebase.google.com/docs/functions/config-env), [Google Cloud secret IAM](https://docs.cloud.google.com/secret-manager/docs/access-control).

## Code added

`supervised-review.mjs` is an unpublished, bounded, in-memory server-side workflow. It uses separate verified user and reviewer allowlists; validates states and privacy-sensitive patterns; withholds the answer until the reviewer separately approves the input and output; allows only the originating user to see the released answer; and tracks a category-only report for review. No provider calls, credential bindings, public endpoints, or paid requests are added. The 6 new tests use synthetic identity fixtures, not real Firebase accounts.

Run `node --test ai-dev/*.test.mjs` to verify the development suite. Do not interpret a passing suite as a production compliance certification.
