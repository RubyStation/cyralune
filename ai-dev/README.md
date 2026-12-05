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
