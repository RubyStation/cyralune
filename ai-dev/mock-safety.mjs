// A deliberately narrow, local-only release gate. This is NOT a live content
// classifier or a substitute for provider-specific youth safety requirements.
// It permits only fixed, known test prompts and their fixed mock output.
import {containsLikelySecret} from './credential-boundary.mjs';
import {mockReply} from '../nyx-static/zentra-ai-preview.mjs';
const prompts=new Set(['test formatting','test markdown']);
export function reviewMockInput(context){
 return Array.isArray(context)&&context.length===1&&context[0]?.role==='user'&&prompts.has(context[0].text)&&!containsLikelySecret(context);
}
export function reviewMockOutput(context,reply){
 return reviewMockInput(context)&&typeof reply==='string'&&reply===mockReply(context)&&!containsLikelySecret([{text:reply}]);
}
