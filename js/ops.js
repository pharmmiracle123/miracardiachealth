// MiracardiacHealth Care Flow - shared helpers for BHIS, Pharmacy, Lab, Surgery, Accounts and Health Information Management pages.
import { auth, db, onAuthStateChanged, signOut, doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where, orderBy, limit, onSnapshot, getDocs, serverTimestamp, arrayUnion } from './config.js';
export { auth, db, doc, getDoc, setDoc, updateDoc, addDoc, collection, query, where, orderBy, limit, onSnapshot, getDocs, serverTimestamp, arrayUnion };
import { startPrivacy } from './rx-security.js';

export const ADMINS = ['onyekamiracle08@gmail.com', 'onyekaudechukwum@gmail.com', 'onyekamiracle08@yahoo.com', 'onyekaudechukwum@yahoo.com', 'admin@miracardiachealth.com'];
export const $ = (id) => document.getElementById(id);
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => '₦' + (Number(n) || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 });
export const when = (t) => { try { const d = t && t.toDate ? t.toDate() : t instanceof Date ? t : t ? new Date(t) : null; return d ? d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'; } catch { return '—'; } };
export const ms = (t) => (t && t.toDate ? t.toDate().getTime() : t ? new Date(t).getTime() : 0);
export const hid = (me) => (me && me.hospitalId) || 'miracardiac';
export const hname = (me) => (me && (me.hospitalName || me.hospitalId)) || 'MiracardiacHealth Network';
export const ROLE_LABEL = { bhis: 'BHIS Officer', pharmacist: 'Pharmacist', lab: 'Laboratory', surgeon: 'Surgeon', anaesthetist: 'Anaesthetist', accountant: 'Accountant', him: 'Health Information Mgmt', doctor: 'Doctor', admin: 'Admin' };

export function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast2 ' + kind; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 3200);
}
export function confetti() {
  const w = document.createElement('div'); w.className = 'conf';
  const cols = ['#14b8a6', '#f59e0b', '#38bdf8', '#34d399', '#fb7185'];
  for (let i = 0; i < 36; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + '%'; e.style.background = cols[i % 5]; e.style.animationDelay = Math.random() * .5 + 's'; w.appendChild(e); }
  document.body.appendChild(w); setTimeout(() => w.remove(), 2400);
}
export async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied ' + text, 'ok'); } catch { toast(text); } }
export async function share(text) { try { if (navigator.share) await navigator.share({ text }); else await copy(text); } catch { } }

/* Unambiguous code, e.g. BH-7K2M9 (case), PB-… (pharmacy bill), LB-… (lab bill), SB-… (surgery bill), FD-… (folder) */
export function newCode(prefix) { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return prefix + '-' + [...crypto.getRandomValues(new Uint8Array(5))].map((n) => a[n % a.length]).join(''); }
export async function createWithCode(col, prefix, data, extra) {
  for (let i = 0; i < 6; i++) {
    const id = newCode(prefix);
    const ref = doc(db, col, id);
    if ((await getDoc(ref)).exists()) continue;
    await setDoc(ref, { ...data, code: id, createdAt: serverTimestamp() });
    if (extra) await extra(id);
    return id;
  }
  throw new Error('Could not make a unique code. Try again.');
}
export const normCode = (v) => String(v || '').trim().toUpperCase().replace(/\s+/g, '');

export async function audit(me, action, ref) {
  try { await addDoc(collection(db, 'opsAudit'), { uid: me.uid, role: me.role, name: String(me.name || me.fullName || me.displayName || me.email || '').slice(0, 80), hospitalId: hid(me), action: String(action).slice(0, 40), ref: String(ref || '').slice(0, 40), at: serverTimestamp() }); } catch { }
}

/* Sign-in + role gate. Resolves to the user profile, or shows an access screen. */
export function boot({ roles, title, sub, icon }) {
  return new Promise((resolve) => {
    const deny = (big, h, p, link) => { document.body.innerHTML = `<div class="deny"><big>${big}</big><h2>${h}</h2><p class="m">${p}</p><a class="btn" style="display:inline-block" href="${link || 'home.html'}">${link ? 'Sign in' : 'Back to home'}</a></div>`; };
    onAuthStateChanged(auth, async (u) => {
      if (!u) return deny('🔒', 'Sign in required', 'Staff sign in to use ' + title + '.', 'Login.html?next=' + encodeURIComponent(location.pathname.split('/').pop()));
      let p = {};
      try { const s = await getDoc(doc(db, 'users', u.uid)); if (s.exists()) p = s.data(); } catch { }
      const email = (u.email || '').toLowerCase();
      const admin = ADMINS.includes(email) || p.role === 'admin';
      const me = { ...p, uid: u.uid, email, name: p.name || p.fullName || u.displayName || email, role: admin ? 'admin' : (p.role || 'patient'), isAdmin: admin };
      const active = admin || ['active', 'approved'].includes(p.status);
      if (!roles.includes(me.role) && !admin) return deny('⛔', 'Not for your role', title + ' is for ' + roles.map((r) => ROLE_LABEL[r] || r).join(', ') + '. Ask the administrator if you need access.');
      if (!active) return deny('⏳', 'Account not active yet', 'The administrator must approve your staff account first.');
      const hn = $('hosp'); if (hn) hn.textContent = hname(me) + ' · ' + (ROLE_LABEL[me.role] || me.role);
      startPrivacy({ purge: [] });
      resolve(me);
    });
  });
}

export function shell({ icon, title, sub, back = 'care-hub.html' }) {
  return `<div class="top"><div class="w"><div class="bar"><a class="back" href="${back}" aria-label="Back">←</a><div><h1>${icon} ${title}</h1><small id="hosp">${sub || ''}</small></div><span class="live"><i></i>LIVE</span></div></div></div>`;
}
export function tabs(el, onChange) {
  el.addEventListener('click', (e) => { const b = e.target.closest('button[data-t]'); if (!b) return; el.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('[data-p]').forEach((p) => { p.hidden = p.dataset.p !== b.dataset.t; }); onChange && onChange(b.dataset.t); });
}
export const statusPill = (s) => ({ open: '<span class="pill b">● Open</span>', closed: '<span class="pill x">Closed</span>', pending: '<span class="pill p">⏳ Pending</span>', paid: '<span class="pill g">✓ Paid</span>', 'awaiting-payment': '<span class="pill p">⏳ Awaiting payment</span>', dispensed: '<span class="pill g">💊 Dispensed</span>', requested: '<span class="pill p">Requested</span>', processing: '<span class="pill b">Processing</span>', resulted: '<span class="pill g">✓ Resulted</span>', scheduled: '<span class="pill b">Scheduled</span>', done: '<span class="pill g">✓ Done</span>', 'in-store': '<span class="pill g">🗄️ In store</span>', 'checked-out': '<span class="pill p">📤 Checked out</span>' }[s] || `<span class="pill x">${esc(s)}</span>`);
/* The shareable ticket shown after any code is raised */
export function ticket(code, label, lines = []) {
  return `<div class="tk"><div class="s">${esc(label)}</div><div class="k">${esc(code)}</div>${lines.map((l) => `<div class="s" style="letter-spacing:.04em;text-transform:none;font-weight:600;margin-top:4px">${l}</div>`).join('')}<div class="row no-print"><button class="btn s" data-copy="${esc(code)}">Copy code</button><button class="btn s l" data-share="${esc(code)}|${esc(label)}">Share</button><button class="btn s l" onclick="print()">Print</button></div></div>`;
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-copy]'); if (c) copy(c.dataset.copy);
  const s = e.target.closest('[data-share]'); if (s) { const [k, l] = s.dataset.share.split('|'); share(`${l}: ${k} — MiracardiacHealth`); }
});
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

/* Live list for the user's hospital, newest first. Needs no composite index (sorted here). */
export function watch(col, H, cb, extra = []) {
  return onSnapshot(query(collection(db, col), where('hospitalId', '==', H), ...extra, limit(400)), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.createdAt) - ms(a.createdAt))), (e) => { console.warn(col, e.code); if (e.code === 'permission-denied') toast('No permission for ' + col + '. Publish the new firestore.rules.', 'err'); });
}
export async function loadCase(code) {
  const c = normCode(code); if (!c) return null;
  const s = await getDoc(doc(db, 'bhisCases', c));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}
export async function listBy(col, field, val, H) {
  try { const s = await getDocs(query(collection(db, col), where(field, '==', val), where('hospitalId', '==', H), limit(100))); return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)); } catch (e) { console.warn(col, e.code); return []; }
}
export const caseBox = (c) => c && !c.id ? `<div class="note">✅ <b>${esc(c.patient)}</b> · ${esc(c.payer)} ${esc(c.bhisNo)}</div>` : c ? `<div class="note" style="background:#ecfdf5;border-color:#a7f3d0;color:#065f46">✅ <b>${esc(c.patient)}</b> · ${esc(c.age || '')} ${esc(c.sex || '')}<br>${esc(c.payer||'BHIS')} <b>${esc(c.bhisNo)}</b> · ${esc(c.visitType || '')} · case <b>${esc(c.code || c.id)}</b></div>` : '';
export const isToday = (t) => { const d = new Date(ms(t)); const n = new Date(); return d.toDateString() === n.toDateString(); };

/* Patient without a visit code: name only; insurance number optional. */
export function walkIn(host, onPick) {
  host.insertAdjacentHTML('beforeend', `<div style="margin-top:14px"><b>No visit code? Enter the patient here</b>
  <label>Patient name</label><input class="wn" maxlength="80">
  <label>Patient type</label><select class="wt"><option>Self-paying</option><option>BHIS</option><option>NHIS</option><option>NNPC</option><option>Other insurance</option></select>
  <label>Insurance / enrollee code (optional)</label><input class="wc" maxlength="30">
  <button type="button" class="btn wg">Use this patient</button></div>`);
  const q = (c) => host.querySelector(c);
  q('.wg').onclick = () => { const patient = q('.wn').value.trim(); if (!patient) return toast('Enter the patient name', 'err');
    const k = { id: '', patient, payer: q('.wt').value, bhisNo: normCode(q('.wc').value) }; onPick(k);
    toast(patient + ' selected (' + k.payer + ')', 'ok'); };
}
