// Netlify treats every named export as a lifecycle event.
import {createBudgetBootstrap} from './bootstrap.js';
export const onPostBuild = createBudgetBootstrap();
