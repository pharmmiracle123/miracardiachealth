// Pharmacist Desk: raise a cost, wait for Accounts to mark it Paid, then dispense.
import {esc,money,when,hid,toast,createWithCode,audit,watch,loadCase,ticket,caseBox,walkIn,db,doc,setDoc,updateDoc,serverTimestamp} from './ops.js?v=39';
export function start(root, me, currentRx) {
  const H = hid(me); let kase = null, rows = [{name:'',qty:1,price:''}], REC = [], BILL = {}, seen = {};
  root.innerHTML = `<style>.tk{border:2px dashed var(--p);border-radius:14px;padding:14px;margin-top:12px;text-align:center}.tk .k{font:800 1.8rem ui-monospace,monospace}.toast2{position:fixed;left:12px;right:12px;bottom:20px;z-index:200;background:#0f172a;color:#fff;padding:12px;border-radius:12px;text-align:center}</style>
  <div class="card"><h3>Raise a cost</h3><label>Patient visit code</label><input id="pb_bh" maxlength="8" placeholder="BH-7K2M9"><button class="btn" id="pb_find">Find patient</button><div id="pb_who"></div>
  <table class="tbl"><thead><tr><th>Medicine</th><th style="width:60px">Qty</th><th style="width:90px">Price ₦</th></tr></thead><tbody id="pb_rows"></tbody></table>
  <button class="btn l" id="pb_add">＋ Add medicine</button><h3 style="margin-top:12px">Total: <span id="pb_tot">₦0</span></h3>
  <button class="btn o" id="pb_raise">🧾 Raise payment code</button><div id="pb_tk"></div></div>
  <div class="card"><h3>Payment queue</h3><div id="pb_list"></div></div>`;
  const q = (id) => root.querySelector('#pb_' + id);
  const total = () => { const t = rows.reduce((a,r) => a + (+r.qty||0) * (+r.price||0), 0); q('tot').textContent = money(t); return t; };
  const draw = () => { q('rows').innerHTML = rows.map((r,i) => `<tr>${['name','qty','price'].map((k) => `<td><input data-i="${i}" data-k="${k}" ${k==='name'?'':'type="number" min="0"'} value="${esc(r[k])}"></td>`).join('')}</tr>`).join(''); total(); };
  q('rows').oninput = (e) => { const d = e.target.dataset; rows[d.i][d.k] = e.target.value; total(); };
  q('add').onclick = () => { rows.push({name:'',qty:1,price:''}); draw(); };
  q('bh').oninput = () => { kase = null; q('who').innerHTML = ''; };
  q('find').onclick = async () => { try { kase = await loadCase(q('bh').value); q('who').innerHTML = caseBox(kase); if (!kase) toast('No visit code like that in your hospital'); } catch (e) { toast('Could not open: ' + (e.code||e.message)); } };
  q('raise').onclick = async () => {
    const items = rows.filter((r) => r.name.trim()).map((r) => ({name:r.name.trim(), qty:+r.qty||0, price:+r.price||0}));
    const amount = items.reduce((a,i) => a + i.qty * i.price, 0);
    if (!kase) return toast('Find the patient first');
    if (!items.length || items.some((i) => i.qty <= 0) || amount <= 0) return toast('Enter each medicine, quantity and price');
    const k = kase; q('raise').disabled = true;
    try {
      const id = await createWithCode('bills','PB',{dept:'pharmacy',amount,status:'pending',hospitalId:H,createdBy:me.uid,createdByName:me.name||me.email},
        (bid) => setDoc(doc(db,'pharmacyRecords',bid),{billCode:bid,caseCode:k.id,bhisNo:k.bhisNo||'',patient:k.patient,rxCode:currentRx(),items,total:amount,status:'awaiting-payment',hospitalId:H,createdBy:me.uid,createdByName:me.name||me.email,createdAt:serverTimestamp()}));
      audit(me,'pharmacy-bill',id);
      q('tk').innerHTML = ticket(id,'PAYMENT CODE',['Amount to pay: <b>'+money(amount)+'</b>','Take this code to the Accounts unit']);
      rows = [{name:'',qty:1,price:''}]; kase = null; q('bh').value = ''; q('who').innerHTML = ''; draw();
    } catch (e) { toast('Could not raise the code: ' + (e.code||e.message)); }
    q('raise').disabled = false;
  };
  const list = () => { q('list').innerHTML = REC.slice(0,60).map((r) => {
    const paid = (BILL[r.billCode]||{}).status === 'paid';
    const state = r.status === 'dispensed' ? '<span class="pill i">💊 Dispensed</span>' : paid ? `<span class="pill i">✓ Paid</span> <button class="btn s" data-d="${esc(r.id)}">Dispense</button>` : '<span class="pill p">⏳ Awaiting payment</span>';
    return `<div class="rec"><div><b>${esc(r.patient)}</b><div class="m">${esc(r.billCode)} · ${money(r.total)} · ${when(r.createdAt)}</div></div><div>${state}</div></div>`; }).join('') || '<p class="m">No costs raised yet.</p>'; };
  q('list').onclick = async (e) => { const b = e.target.closest('[data-d]'); if (!b) return; b.disabled = true;
    try { await updateDoc(doc(db,'pharmacyRecords',b.dataset.d),{status:'dispensed',dispensedBy:me.uid,dispensedByName:me.name||me.email,dispensedAt:serverTimestamp()}); audit(me,'dispense',b.dataset.d); import('./stock.js').then((m) => m.deductStock(b.dataset.d)); toast('Marked as dispensed'); }
    catch (err) { toast('Could not dispense: ' + (err.code||err.message)); b.disabled = false; } };
  watch('pharmacyRecords', H, (l) => { REC = l; list(); });
  watch('bills', H, (l) => { BILL = {}; l.forEach((b) => { BILL[b.id] = b; if (seen[b.id] && seen[b.id] !== 'paid' && b.status === 'paid') toast('💳 ' + b.id + ' is PAID, ready to dispense'); seen[b.id] = b.status; }); list(); });
  const host = document.createElement('div'); q('who').after(host); walkIn(host, (k) => { kase = k; q('bh').value = ''; q('who').innerHTML = caseBox(k); });
  draw(); list();
}
