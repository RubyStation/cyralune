// Narrow local privacy prevention. No network access, logging, or collection.
// This does not establish identity or detect all personal or unsafe content.
const patterns=[
 /\b(?:sk-ant-[A-Za-z0-9_-]{12,}|sk-proj-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{20,}|AIza[A-Za-z0-9_-]{35})/,
 /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,
 /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
 /(?:^|[^\d])(?:\+1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}(?!\d)/,
 /\b\d{3}-\d{2}-\d{4}\b/,
 /\b(?:password|passcode|api[_ -]?key|secret[_ -]?key)\s*[:=]\s*\S+/i
];
export function containsLikelyPrivateText(text){
 return typeof text==='string'&&patterns.some(pattern=>pattern.test(text));
}
export function containsLikelyPrivateContext(messages){
 return Array.isArray(messages)&&messages.some(message=>containsLikelyPrivateText(message?.text));
}
