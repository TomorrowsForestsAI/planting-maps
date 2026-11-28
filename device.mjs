export const maxFixAge=30000;
export function freshFix(fix,now=Date.now()) {
  return !!fix && Number.isFinite(fix.lat) && Math.abs(fix.lat)<=90
    && Number.isFinite(fix.lon) && Math.abs(fix.lon)<=180
    && Number.isFinite(fix.accuracy) && fix.accuracy>=0
    && Number.isFinite(fix.time) && fix.time<=now && now-fix.time<maxFixAge;
}
export async function fingerprint(bytes) {
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');
}
export function pdfHeader(bytes) {
  return new TextDecoder('latin1').decode(new Uint8Array(bytes,0,Math.min(1024,bytes.byteLength))).includes('%PDF-');
}
