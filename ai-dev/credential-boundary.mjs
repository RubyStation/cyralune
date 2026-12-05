// Developer credential boundary: local mock tokens only, not provider API keys.
import {createHash,timingSafeEqual} from 'node:crypto';
const digest=value=>createHash('sha256').update(value,'utf8').digest();
export function createMockCredentialVerifier(token){
 if(typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))throw new Error('Invalid local developer credential.');
 const expected=digest(token);
 return Object.freeze({
  accepts(header){
   if(typeof header!=='string'||!/^Bearer [a-f0-9]{48}$/.test(header))return false;
   return timingSafeEqual(digest(header.slice(7)),expected);
  }
 });
}
// Narrow privacy check: catch recognizable credential-like strings before mock
// context recall can reflect them. This is NOT a comprehensive safety system.
export function containsLikelySecret(messages){
 return messages.some(m=>/\b(?:sk-ant-[A-Za-z0-9_-]{12,}|sk-proj-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{20,}|AIza[A-Za-z0-9_-]{35})|-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/.test(m.text));
}
