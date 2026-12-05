// Verify server-side configuration wiring with an inert fixture only.
// This is not a production credential binding or a public endpoint.
import {createMockSecretAccess, TEST_SECRET_NAME} from '../../ai-dev/mock-secret-access.mjs';

export function createNetlifyReadinessConfig(env = process.env) {
  return Object.freeze({
    async checkTestSecret() {
      return createMockSecretAccess({
        readSecret(name) {
          if (name !== TEST_SECRET_NAME) throw new Error('Unsupported secret.');
          return env[name];
        }
      }).available();
    }
  });
}
