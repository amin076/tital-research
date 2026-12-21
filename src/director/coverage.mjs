// Conservative structural screen. Distinct publications can still share
// an upstream source, so passing this screen never certifies independence.
const fingerprint=text=>text.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
// Group known issuer hosts only. Shared public suffixes do not imply ownership.
const issuerDomains=['bhp.com'];
function host(url) {
  const name=new URL(url).hostname.toLowerCase().replace(/\.$/,'').replace(/^www\./,'');
  return issuerDomains.find(domain=>name===domain||name.endsWith('.'+domain))??name;
}
function distinct(a,b) {
  const left=host(a.url),right=host(b.url);
  if(left===right||left.endsWith('.'+right)||right.endsWith('.'+left))return false;
  if(!a.sha256||!b.sha256||a.sha256===b.sha256)return false;
  const x=fingerprint(a.excerpt),y=fingerprint(b.excerpt);
  return !x.includes(y)&&!y.includes(x);
}
function usableSupport(c) {
  if(c?.role!=='SUPPORT'||typeof c.excerpt!=='string'||!c.excerpt.trim())return false;
  const url=typeof c.url==='string' ? URL.parse(c.url) : null;
  return url?.protocol==='https:'||url?.protocol==='http:';
}
export function coverage(findings) {
  const claims=findings.map(f=>{
    const citations=f.citations.filter(usableSupport);
    const diverse=citations.some((a,i)=>citations.slice(i+1).some(b=>distinct(a,b)));
    const reason=['MIXED','CONTRADICTED'].includes(f.verdict)?'CONFLICT':
      f.verdict!=='SUPPORTED'?'INSUFFICIENT':
      citations.length<2?'MISSING_CORROBORATION':
      !diverse?'POSSIBLE_REPUBLICATION':'DIVERSE_UNVERIFIED';
    return {claimId:f.claimId,reason};
  });
  const status=claims.some(c=>c.reason==='CONFLICT')?'CONTESTED':
    claims.length&&claims.every(c=>c.reason==='DIVERSE_UNVERIFIED')?'PROVISIONAL':'PARTIAL';
  return {status,claims};
}
