/* Part DNA: turns a messy part string into one canonical part. Rules only, runs in the browser. */
/* ---------- Part DNA decoder (rules first) ---------- */
export const DIM={60:[[10,26,8],[12,28,8],[15,32,9],[17,35,10],[20,42,12],[25,47,12],[30,55,13],[35,62,14],[40,68,15],[45,75,16],[50,80,16]],
62:[[10,30,9],[12,32,10],[15,35,11],[17,40,12],[20,47,14],[25,52,15],[30,62,16],[35,72,17],[40,80,18],[45,85,19],[50,90,20]],
63:[[10,35,11],[12,37,12],[15,42,13],[17,47,14],[20,52,15],[25,62,17],[30,72,19],[35,80,21],[40,90,23],[45,100,25],[50,110,27]]};
const BRANDS=['SKF','FAG','NBC','NTN','KOYO','ZKL','TIMKEN','NSK','FENNER','GATES','DUNLOP','SCHNEIDER','SIEMENS','ABB','CROMPTON','KIRLOSKAR'];
const sealOf=t=>/2RS|RS1|RSH|LLU|DDU| RS |SEALED|RUBBER/.test(t)?'sealed':/ZZ|2Z| Z |SHIELD|METAL/.test(t)?'shielded':/ OPEN /.test(t)?'open':'';
function brg(s,c,seal,brand,method,conf){
 const dim=DIM[s][c],d=dim?dim[0]:(c<4?[10,12,15,17][c]:c*5),code=`${s}${String(c).padStart(2,'0')}`;
 const sl={sealed:'rubber-sealed both sides',shielded:'metal-shielded',open:'open'}[seal]||'seal type not stated';
 return {fam:'bearing',code,seal,brand,key:'brg-'+code,method,conf,
  label:`Ball bearing ${code}${seal==='sealed'?'-2RS':seal==='shielded'?'-ZZ':''}`,
  spec:`Deep-groove, ${d} mm bore${dim?`, ${dim[1]} mm OD, ${dim[2]} mm wide`:''}, ${sl}`};
}
export function decode(raw){
 const t=' '+String(raw||'').toUpperCase().replace(/[×*]/g,'X').replace(/[^A-Z0-9X\-\/\. ]/g,' ').replace(/\s+/g,' ').trim()+' ';
 const brand=BRANDS.find(b=>new RegExp('[^A-Z]'+b+'[^A-Z]').test(t))||'';
 let m;
 if(/CONTACTOR/.test(t)&&(m=t.match(/(\d{1,3}) ?A(MP)?[^A-Z]/))){
  const v=t.match(/(\d{3}) ?V/);
  return {fam:'contactor',amps:+m[1],volt:v?+v[1]:0,brand,key:`ctr-${m[1]}`,method:'code rules',conf:v?.95:.75,
   label:`Contactor ${m[1]} A`,spec:v?`${v[1]} V coil`:'coil voltage not stated'};
 }
 const hp=t.match(/(\d+(\.\d+)?) ?HP/),kw=t.match(/(\d+(\.\d+)?) ?KW/);
 if(/MOTOR/.test(t)&&(hp||kw)||hp){
  const p=hp?+hp[1]:Math.round(+kw[1]/.746*2)/2,r=t.match(/(\d{3,4}) ?RPM/);
  return {fam:'motor',hp:p,rpm:r?+r[1]:0,brand,key:'mtr-'+p,method:'code rules',conf:r?.9:.7,label:`Induction motor ${p} HP`,spec:r?`${r[1]} rpm`:'speed not stated'};
 }
 if(/OIL ?SEAL/.test(t)&&(m=t.match(/(\d{1,3}) ?X ?(\d{1,3}) ?X ?(\d{1,2})/)))
  return {fam:'seal',brand,key:`seal-${m[1]}x${m[2]}x${m[3]}`,method:'code rules',conf:.95,label:`Oil seal ${m[1]}×${m[2]}×${m[3]}`,spec:'Shaft × bore × width, mm'};
 if(m=t.match(/[^0-9](6[023])(\d{2})(?![0-9])/)){const s=+m[1],c=+m[2],seal=sealOf(t.slice(m.index)+' ');return brg(s,c,seal,brand,'code rules',seal?.97:.85);}
 if(/BRG|BEARING|BRNG/.test(t)&&(m=t.match(/(\d{1,3}) ?X ?(\d{1,3})(?: ?X ?(\d{1,2}))?/))){
  for(const s of [60,62,63]){const c=DIM[s].findIndex(x=>x[0]==m[1]&&x[1]==m[2]&&(!m[3]||x[2]==m[3]));if(c>=0)return brg(s,c,sealOf(t),brand,'size lookup',m[3]?.9:.8);}
 }
 if((/BELT|FENNER|GATES|DUNLOP/.test(t)||/^ (SPZ|SPA|SPB|SPC|[ABCD]) ?-? ?\d{2,4} $/.test(t))&&(m=t.match(/[^A-Z](SPZ|SPA|SPB|SPC|A|B|C|D) ?-? ?(\d{2,4})(?![0-9])/))){
  const sp=m[1].startsWith('SP');
  return {fam:'belt',sec:m[1],len:+m[2],brand,key:`belt-${m[1]}-${m[2]}`,method:'code rules',conf:.95,label:`V-belt ${m[1]}-${m[2]}`,spec:`Section ${m[1]}, ${m[2]} ${sp?'mm':'inch'} length`};
 }
 return null;
}
/* one canonical id per part, used by the accuracy test */
export function canon(d){
 if(!d)return '';
 if(d.fam==='bearing')return d.code+(d.seal==='sealed'?'-2RS':d.seal==='shielded'?'-ZZ':'');
 if(d.fam==='belt')return `${d.sec}-${d.len}`;
 if(d.fam==='contactor')return `CTR ${d.amps}A`;
 if(d.fam==='seal')return 'SEAL '+d.key.slice(5);
 if(d.fam==='motor')return `MOTOR ${d.hp}HP`;
 return '';
}
export const norm=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9.]/g,'');
export function relate(q,l){
 if(!q||!l||q.fam!==l.fam)return null;
 const bn=q.brand&&l.brand&&q.brand!==l.brand?` (${l.brand} for ${q.brand}, same ISO size)`:'';
 if(q.fam==='bearing'){
  if(q.code!==l.code)return null;
  const a=q.seal,b=l.seal;
  if(a&&b&&a===b)return ['exact','Same code and seal'+bn];
  if(!a&&b)return ['exact',`Same code; sheet says ${b}`+bn];
  if(!a&&!b)return ['exact','Same code'+bn];
  if(a==='shielded'&&b==='sealed')return ['drop-in','Sealed instead of shielded: equal or better protection'];
  if(a==='sealed'&&b==='shielded')return ['verify','Shielded, not sealed: fine for clean dry duty; check for dust or wash-down'];
  return ['verify','Sheet does not say sealed or shielded; ask on the ping'];
 }
 if(q.fam==='belt')return q.sec===l.sec&&q.len===l.len?['exact','Same section and length'+bn]:null;
 if(q.fam==='seal')return q.key===l.key?['exact','Same size'+bn]:null;
 if(q.fam==='contactor'){
  if(q.volt&&l.volt&&q.volt!==l.volt)return null;
  if(q.amps===l.amps)return ['exact','Same rating'+(l.volt?`, ${l.volt} V coil`:'')];
  if(l.amps>q.amps&&l.amps<=q.amps*1.6)return ['drop-in',`${l.amps} A instead of ${q.amps} A: higher rating, same coil`];
  return null;
 }
 if(q.fam==='motor'){
  if(q.rpm&&l.rpm&&q.rpm!==l.rpm)return null;
  if(q.hp===l.hp)return ['exact','Same power'+(l.rpm?` and ${l.rpm} rpm`:'')];
  if(l.hp>q.hp&&l.hp<=q.hp*1.5)return ['verify',`${l.hp} HP instead of ${q.hp} HP: check frame size and mounting`];
 }
 return null;
}
const tri=s=>{s=' '+String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';const g=new Set();for(let i=0;i<s.length-2;i++)g.add(s.slice(i,i+3));return g};
export const sim=(a,b)=>{const A=tri(a),B=tri(b);let n=0;A.forEach(x=>B.has(x)&&n++);return n/Math.max(1,Math.min(A.size,B.size))};

