// Only UTF-8 hashing and UUID generation are required for the local evidence engine.
import hash from 'hash.js/lib/hash/sha/256.js';
import equal from 'fast-deep-equal/es6/index.js';
import ip from 'ipaddr.js';
import {Buffer} from 'buffer/';
export {Buffer};
export const randomUUID=()=>globalThis.crypto.randomUUID();
export const isDeepStrictEqual=equal;
export const isIP=s=>ip.IPv4.isValidFourPartDecimal(s)?4:ip.IPv6.isValid(s)?6:0;
export function createHash(algorithm) {
  if(algorithm!=='sha256')throw Error('Unexpected hash algorithm');
  const state=hash();
  return {update(data) {
    state.update(typeof data==='string'?new TextEncoder().encode(data):data);
    return this;
  },digest(format) {
    if(format!=='hex')throw Error('Unexpected digest format');
    return state.digest('hex');
  }};
}
function unavailable(){throw Error('Server-only operation disabled in this preview');}
export {unavailable as execFile, unavailable as spawnSync, unavailable as fileURLToPath,
  unavailable as mkdir, unavailable as readFile, unavailable as writeFile, unavailable as rename,
  unavailable as dirname, unavailable as parallelTool, unavailable as runRole, unavailable as geminiTransport};
