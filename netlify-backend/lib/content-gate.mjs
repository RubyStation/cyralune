// Server-only gate. Neither a live classifier nor a provider connector.
// A missing, malfunctioning or unverified classifier must never allow text.
import {containsLikelyPrivateText} from '../../nyx-static/zentra-ai-safety.mjs';

const normalize = text => text.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '');
function containsPrivate(text) {
  const normalized = normalize(text);
  return containsLikelyPrivateText(normalized) ||
    /\b(?:zg_[a-f0-9]{64}|nfp_[A-Za-z0-9_-]{20,}|gcp_[A-Za-z0-9_-]{20,})\b/.test(normalized) ||
    /\bBearer\s+[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/i.test(normalized) ||
    /(?:^|[^\d])(?:\d[ -]?){11,18}\d(?!\d)/.test(normalized) ||
    /\b(?:home address|street address|credit card|social security number)\s*[:=]\s*\S+/i.test(normalized);
}

// The classifier is a trusted, independently validated dependency; callers
// must not derive its result from browser-supplied flags or a chat reply.
export function createContentGate({classify, timeoutMs = 3000} = {}) {
  if (typeof classify !== 'function' || !Number.isSafeInteger(timeoutMs) ||
      timeoutMs < 1 || timeoutMs > 10000) throw new Error('Verified classifier required.');
  const review = async (kind, text) => {
    if (typeof text !== 'string' || !text.trim() || text.length > 16000) return {allowed: false, reason: 'invalid'};
    if (containsPrivate(text)) return {allowed: false, reason: 'privacy'};
    const controller = new AbortController();
    let timer;
    try {
      const result = await Promise.race([
        Promise.resolve().then(() => classify({kind, text, signal: controller.signal})),
        new Promise((_, reject) => {
          timer = setTimeout(() => { controller.abort(); reject(new Error('Timeout')); }, timeoutMs);
        })
      ]);
      if (result?.decision === 'allow') return {allowed: true};
      return {allowed: false, reason: 'content'};
    } catch {
      return {allowed: false, reason: 'unavailable'};
    } finally {
      clearTimeout(timer);
    }
  };
  return Object.freeze({
    input: text => review('input', text),
    output: text => review('output', text)
  });
}
