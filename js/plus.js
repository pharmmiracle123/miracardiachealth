// Hospital Plus: one engine, ten modules.
import {boot,$,esc,money,when,hid,toast,watch,audit,db,doc,collection,addDoc,updateDoc,serverTimestamp} from './ops.js?v=39';
const day = () => new Date().toLocaleDateString('en-CA');
const late = (d) => d && d < day();
// field = [key, label, type or options]; "?" at the end of a label means optional
export const MODULES = {
 claims:{t:'Insurance claims',i:'🧾',c:'claims',f:[['patient','Patient'],['insurer','Insurer / HMO'],['enrollee','Enrollee code'],['authCode','Approval code?'],['amount','Amount ₦','number']],s:['Awaiting approval','Approved','Submitted','Paid','Rejected'],sum:'amount'},
 stock:{t:'Drug stock',i:'📦',c:'stock',f:[['name','Drug and strength'],['qty','Quantity','number'],['reorder','Reorder level','number'],['batch','Batch?'],['expiry','Expiry date','date']],flag:(r)=>[r.qty<=r.reorder&&'Reorder',late(r.expiry)?'Expired':r.expiry&&(new Date(r.expiry)-Date.now())<90*864e5&&'Expires soon'],edit:'qty'},
 queue:{t:'Patient queue',i:'🎫',c:'queue',f:[['patient','Patient'],['unit','Unit',['Doctor','Laboratory','Pharmacy','Accounts','Nursing']],['priority','Priority',['Normal','Emergency']]],s:['Waiting','Called','Seen','Left'],today:true},
 blood:{t:'Blood bank',i:'🩸',c:'bloodUnits',f:[['donor','Donor name or ID'],['group','Blood group',['O+','O-','A+','A-','B+','B-','AB+','AB-']],['screen','Screening',['Pending','Passed','Failed']],['expiry','Expiry date','date'],['patient','Cross-matched for?'],['phone','Donor phone?','tel']],s:['In stock','Cross-matched','Issued','Discarded'],flag:(r)=>[late(r.expiry)&&'Expired',r.screen!=='Passed'&&'Do not issue'],guard:(r,s)=>['Cross-matched','Issued'].includes(s)&&(r.screen!=='Passed'||late(r.expiry))&&'Unit is unscreened, failed or expired'},
 vital:{t:'Birth, death and mortuary',i:'📜',c:'vitalRecords',f:[['kind','Record',['Birth','Death','Mortuary admission']],['name','Name (baby or deceased)'],['date','Date','date'],['relative','Mother / next of kin'],['details','Details?'],['charges','Charges ₦?','number']],s:['Open','Certified','Released'],sum:'charges'},
 portal:{t:'Send to patient portal',i:'📱',c:'portal',f:[['email','Patient account email','email'],['kind','Type',['Lab result','Payment code','Receipt','Discharge summary']],['text','Details','area']]},
 reminders:{t:'Reminders',i:'⏰',c:'reminders',f:[['patient','Patient'],['phone','Phone','tel'],['due','Date','date'],['message','Message','area']],s:['To send','Sent'],flag:(r)=>[r.status==='To send'&&r.due<=day()&&'Due']},
 anc:{t:'Antenatal and immunisation',i:'🤰',c:'careSchedule',f:[['patient','Mother / child'],['phone','Phone','tel'],['item','Visit or vaccine'],['due','Due date','date']],s:['Scheduled','Done'],flag:(r)=>[r.status==='Scheduled'&&late(r.due)&&'Missed']},
 ambulance:{t:'Ambulance dispatch',i:'🚑',c:'ambulance',f:[['caller','Caller'],['phone','Phone','tel'],['pickup','Pickup location'],['vehicle','Vehicle?'],['driver','Driver?']],s:['Received','Dispatched','On scene','Completed','Cancelled']},
 equipment:{t:'Equipment maintenance',i:'🛠️',c:'equipment',f:[['name','Equipment'],['place','Location'],['due','Next service','date'],['fault','Fault?']],s:['Working','Faulty','Under repair','Retired'],flag:(r)=>[late(r.due)&&'Service overdue'],edit:'due'}
};
export async function start(root) {
 const me = await boot({roles:['bhis','him','doctor','pharmacist','lab','accountant','surgeon','anaesthetist','nurse'],title:'Hospital Plus'});
 const key = new URLSearchParams(location.search).get('m'), M = MODULES[key], H = hid(me);
 if (!M) { root.innerHTML = '<div class="card">' + Object.entries(MODULES).map(([k,m]) => `<a class="item" href="?m=${k}" style="text-decoration:none;color:inherit"><b>${m.i} ${m.t}</b><span>›</span></a>`).join('') + '</div>'; return; }
 $('title').textContent = M.i + ' ' + M.t;
 const input = ([k,l,t]) => { const req = l.endsWith('?') ? '' : 'required', n = `name="${k}" ${req}`;
  return `<label>${l.replace('?',' (optional)')}</label>` + (Array.isArray(t) ? `<select ${n}>${t.map((o) => `<option>${o}</option>`).join('')}</select>` : t === 'area' ? `<textarea ${n} maxlength="1000"></textarea>` : `<input ${n} type="${t||'text'}" ${t==='number'?'min="0"':'maxlength="120"'}>`); };
 root.innerHTML = `<form class="card" id="f">${M.f.map(input).join('')}<button class="btn">Save</button></form><div class="card"><input id="find" placeholder="🔍 Search"><p class="m" id="sum"></p><div id="list"></div></div>`;
 let R = [];
 const draw = () => {
  const q = $('find').value.toLowerCase();
  let L = R.filter((r) => (!M.today || (r.day === day())) && JSON.stringify(r).toLowerCase().includes(q));
  if (key === 'queue') L.sort((a,b) => (b.priority==='Emergency') - (a.priority==='Emergency') || a.number - b.number);
  $('sum').textContent = `${L.length} record(s)` + (M.sum ? ' · ' + money(L.reduce((a,r) => a + (+r[M.sum]||0), 0)) : '');
  $('list').innerHTML = L.slice(0,100).map((r) => {
   const flags = (M.flag ? M.flag(r) : []).filter(Boolean).map((x) => `<span class="pill r">${x}</span>`).join(' ');
   const info = M.f.filter(([k]) => r[k] !== '' && r[k] != null).map(([k,l]) => `${l.replace('?','')}: ${esc(r[k])}`).join('<br>');
   const p = String(r.phone||'').replace(/\D/g,'').replace(/^0/,'234'), msg = encodeURIComponent(r.message || `MiracardiacHealth reminder${r.item?': '+r.item:''}${r.due?' on '+r.due:''}`);
   return `<div class="item" style="flex-direction:column;align-items:stretch"><div>${r.number?`<b style="font-size:1.4rem">No. ${r.number}</b><br>`:''}<span class="m">${info}<br>${when(r.createdAt)}</span><br>${flags}</div>
   ${M.s?`<select data-s="${r.id}">${M.s.map((s) => `<option ${s===r.status?'selected':''}>${s}</option>`).join('')}</select>`:''}
   ${M.edit?`<button class="btn s l" data-e="${r.id}">Update ${M.edit==='qty'?'quantity':'service date'}</button>`:''}
   ${p?`<div style="display:flex;gap:8px"><a class="btn s" target="_blank" rel="noopener" href="https://wa.me/${p}?text=${msg}">WhatsApp</a><a class="btn s l" href="sms:+${p}?body=${msg}">SMS</a></div>`:''}</div>`; }).join('') || '<div class="empty">Nothing here yet</div>';
 };
 $('f').onsubmit = async (e) => { e.preventDefault(); const form = e.target, btn = form.querySelector('button'); btn.disabled = true;
  const d = Object.fromEntries(new FormData(form)); M.f.forEach(([k,,t]) => { d[k] = t === 'number' ? Number(d[k]) || 0 : String(d[k]).trim(); });
  if (d.email) d.email = d.email.toLowerCase();
  if (M.today) { d.day = day(); d.number = R.filter((r) => r.day === d.day).length + 1; }
  if (M.s) d.status = M.s[0];
  try { const x = await addDoc(collection(db, M.c), {...d, hospitalId:H, createdBy:me.uid, createdAt:serverTimestamp()}); audit(me, key+'-add', x.id); form.reset(); toast(d.number ? 'Queue number ' + d.number : 'Saved', 'ok'); }
  catch (err) { toast('Not saved: ' + (err.code||err.message), 'err'); }
  btn.disabled = false; };
 const save = async (id, patch) => { try { await updateDoc(doc(db, M.c, id), patch); audit(me, key+'-update', id); toast('Updated','ok'); } catch (e) { toast('Not updated: ' + (e.code||e.message), 'err'); draw(); } };
 $('list').onchange = (e) => { const id = e.target.dataset.s; if (!id) return; const r = R.find((x) => x.id === id), no = M.guard && M.guard(r, e.target.value); if (no) { toast(no,'err'); return draw(); } save(id, {status:e.target.value}); };
 $('list').onclick = (e) => { const id = e.target.dataset.e; if (!id) return; const r = R.find((x) => x.id === id), v = prompt(M.edit === 'qty' ? 'New quantity' : 'Next service date (YYYY-MM-DD)', r[M.edit]); if (v == null || v === '') return;
  if (M.edit === 'qty' ? !(Number(v) >= 0) : !/^\d{4}-\d\d-\d\d$/.test(v)) return toast('That value is not valid','err'); save(id, {[M.edit]: M.edit === 'qty' ? Number(v) : v}); };
 $('find').oninput = draw;
 watch(M.c, H, (l) => { R = l; draw(); });
}
