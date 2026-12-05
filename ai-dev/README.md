# Zentra Intelligence — readiness checklist

Current status: local simulated responses only. Browser preview and local Node development server are separate. No external model requests, billing, cloud deployment or API credentials are implemented.

## Local tests

From the repository root, run `node --test ai-dev/server.test.mjs` using Node 20 or newer.

The development server is loopback-only. Do not publish it, expose it through a tunnel, or add it to Firebase Hosting. It has a random temporary local developer token; this is not a production user-authentication system. Do not commit any secrets or real provider keys.

## Current limits

- 8 mock requests per minute, one active backend request.
- 40 successful mock requests per UTC day.
- 100,000 input characters and 60,000 output characters per UTC day.
- 20 context messages, 16,000 context characters and 6,000 output characters per response.
- The local CLI server persists aggregate counters in a private directory under the operator's home directory, outside the hosting root. Tests may use temporary or in-memory storage. File transactions are single-host and fail closed on lock or corruption; they are not distributed production quotas or real financial limits.
- If storage is unavailable, the mock endpoint returns 503 rather than granting extra usage. A stale lock requires operator investigation before restarting.
- The authenticated usage endpoint reports aggregate counters only.
- Paid requests are disabled unconditionally.

## Required before any live release

A responsible authorized operator must review the provider terms, eligibility, intended audience, applicable device/network rules, and privacy requirements. Production needs authenticated users, durable atomic quotas and actual token/cost accounting, provider-side spending controls, managed server-side secrets, age-appropriate safety safeguards, abuse monitoring with data minimization, deletion and retention rules, and explicit disclosure of what leaves the browser. Do not use a public unauthenticated endpoint or put credentials in the static frontend. Review and test all of these before enabling live access. This checklist is not a certification of production security.

Voice is deferred.

## Credential and safety boundaries

The mock server now verifies its temporary random developer credential using a server-side digest and constant-time comparison. It does not implement managed provider secret storage. Never put actual credentials in test messages, browser storage, source files, screenshots or logs. A narrow credential-pattern check rejects certain likely secrets without reflecting them; this is not comprehensive personal-data detection, moderation, or an age-appropriate AI safety system. The browser preview is separate from this test server.

For a live deployment, an eligible responsible operator must configure managed secrets with least-privilege service access, rotation/revocation, access auditing and sanitized error handling; verify provider eligibility and permission to serve the intended audience; and test provider safety controls, crisis response, age-appropriate content boundaries, privacy, abuse handling and cost enforcement. No live provider is enabled by these changes. Do not acquire or insert live credentials for the mock server.

## Firebase-compatible authentication foundation (mock only)

`firebase-auth.mjs` defines a server-side authentication boundary for a trusted Firebase Admin SDK adapter. It requires explicit project configuration and an operator-maintained UID allowlist, requests revocation checks, rejects anonymous sessions, and returns only a verified UID. `authenticated-mock.mjs` is a request/response contract, not an exposed HTTP endpoint: it checks origin, request size, media type and authentication, then reuses mock validation, credential detection and quotas. It does not accept a user ID from the client as proof of identity. No live model, managed secret, Firebase Admin SDK initialization, frontend sign-in or deployment is enabled.

Run `node --test ai-dev/*.test.mjs` to include the 11 authentication/handler tests alongside the original 13 tests. The new tests use synthetic tokens and a test verifier; real Firebase verification/revocation and production authentication still need integration testing by an authorized operator. The in-process limiter and mock quota are not distributed production abuse or cost controls. Do not expose the mock handler or bypass the fail-closed live-mode guard. The separate safety, privacy, eligibility and production readiness requirements above remain in effect; a privacy notice alone is not a substitute for those controls.

## Protected mock safety and budget prototype

`createProtectedMockHandler` is an unpublished test-only handler. It preserves the existing development handlers and original tests. Its safety gate permits just the predefined `test formatting` and `test markdown` single-turn prompts and checks the entire fixed mock reply before releasing it. No arbitrary conversation is approved by this gate; it is not a real content classifier, comprehensive personal-information detection system, crisis-response system, or age-verification system. No logs or externally transmitted messages are introduced. Real safeguards, monitoring and privacy review remain separate release blockers.

The protected mock handler requires a separate budget store, using the existing single-host atomic transaction contract in a dedicated test directory (never share the daily quota directory). The synthetic $10 ledger persists across test handler instances, does not reset daily, never grants over-budget responses, and rejects corrupt/contended storage. Costs use UTF-8 byte counts as synthetic units at illustrative short-prompt rates, not real provider tokens or real bills. A budget rejection may still consume a local daily mock quota reservation, conservatively. This is not a distributed production ledger, provider spending cap, or permission to make paid requests. No provider credentials, live API calls, or deployment are enabled. An eligible operator must verify actual provider token accounting, spend controls and production requirements before live use.

Run `node --test ai-dev/*.test.mjs` to execute all 32 tests (24 existing plus 8 added).

## Managed-secret access contract (synthetic test only)

`createCredentialProtectedMockHandler` adds a server-side injected reader for the fixed test secret name `ZENTRA_TEST_CREDENTIAL`. Only synthetic fixture values are accepted; no provider API key may be used. The reader runs after authentication and mock input review, returns only an availability decision, suppresses error details, and is rechecked for each approved request so missing or rotated test credentials fail closed without reserving budget. No secret service is configured, and no real credential is retrieved by the application. This is a contract test, not managed storage or actual key rotation. The other local mock handlers remain unchanged in behavior. All 38 tests can be run using `node --test ai-dev/*.test.mjs`.

Do not create live credentials for this build. Before proceeding to a live release, an eligible responsible operator must verify provider and intended-audience obligations, implement and test real input/output safety and privacy safeguards, actual Firebase authentication and durable distributed spend controls, then provision least-privilege managed secret access and verify it without exposing values. No hosting rewrites, provider requests or paid services are part of this prototype.

## Browser privacy and safety guidance

The AI preview now blocks recognizable credentials, email addresses, formatted US phone numbers and other narrow patterns before accepting new messages or conversation names. It checks context and proposed reply before streaming. The authenticated mock backend uses the same privacy gate. These checks are deliberately incomplete: do not submit actual private information. False positives may occur. Existing saved chats are not deleted; users can review or clear them using the existing privacy controls. The safety page discloses that responses are simulated and provides guidance on how to report concerns to a trusted adult or operator; it does not transmit reports or claim that a monitored reporting service exists. There are 41 local tests, including the original 38.

## Required production review — live release remains blocked

Anthropic's [guidelines for organizations serving minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors) and [child safety guidance for developers](https://support.claude.com/en/articles/15591275-child-safety-guidance-for-developers) require a deployment-specific safety program. A responsible eligible operator must establish and verify:

- Eligibility, provider terms and the intended audience; verified access/age assurance suitable to the audience, without collecting unnecessary identity data. Self-declared age or an unadvertised URL is not verification.
- Actual input and output moderation, including a provider-recommended child-safety system prompt if available, independent safety testing, human escalation and controls for high-risk content; do not release unreviewed streaming output to users.
- An accessible reporting mechanism monitored by an accountable operator, incident-response process, data retention/deletion rules and applicable child privacy obligations. The preview guidance is not a reporting backend or a privacy-law certification.
- Production authentication, durable distributed limits, accurate provider-cost accounting, provider-side controls and managed credential storage with restricted service access.
- Verified disclosures of external data processing, clear AI labeling, accessible education and review before any deployment.

No checkbox, passing mock suite or configuration switch establishes provider eligibility or legal compliance. The operator must validate controls in a supervised environment and document their evidence before enabling any live model. No live provider connector, paid credentials or deployed backend were added here.

## Actual local browser-to-backend integration

Run `node ai-dev/local-preview-server.mjs` from the repository root, then open the printed `http://127.0.0.1:<port>/` address on the same computer. Start a new conversation and enter `test formatting` or `test markdown`. The actual Zentra UI sends the approved single-turn prompt to a separate loopback HTTP development backend; the response is reviewed and displayed with the existing Markdown renderer. Stop works during the local request. This test fixture uses a random temporary page nonce, exact origin/host checks, private backend token and allowlisted static assets; it does not accept arbitrary prompts, provide production authentication or enable live models. The nonce is not a provider credential. The hosted Zentra frontend cannot activate this transport; it remains in its original local preview mode. Do not deploy or tunnel either development server. No real API key, paid request or external model is involved.

Run `node --test ai-dev/*.test.mjs` (43 tests, including two added loopback/client tests). The tests verify actual local HTTP request/response and access controls; rendered browser appearance has not been verified by automation. The production review requirements remain outstanding.

## Supervised review and adult handoff

See [ADULT-OPERATOR-HANDOFF.md](ADULT-OPERATOR-HANDOFF.md) for the outstanding production safeguards, approved operator responsibilities, and secure credential storage during a future reviewed deployment. The in-memory supervised review workflow does not enable live model access. The local suite now contains 49 tests.

## Netlify hosting readiness (no AI requests)

The root `netlify.toml` configures an isolated Netlify site: publish `netlify-backend/public` and functions `netlify-backend/functions`. Firebase hosting remains unchanged. The only deployed-capable function is a non-sensitive, read-only readiness probe at `/.netlify/functions/readiness`. No chat, secrets, provider calls, cross-origin access, development-server exposure or live model integration is enabled. An eligible operator can import the repository into a separate Netlify project to validate the free hosting environment; do not configure live keys or activate AI services. The local test suite now contains 52 tests. This checks hosting readiness only, not production compliance.
