// Netlify verifies its signed deploy event before invoking this handler.
// This is an event subscription, not a public chat or HTTP request handler.
import {createDeployBudgetBootstrap} from '../lib/deploy-budget-bootstrap.mjs';
export default {deploySucceeded: createDeployBudgetBootstrap()};
