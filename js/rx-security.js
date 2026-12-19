// Shared prescription-privacy helpers: hospital id, audit trail, lookup lock-out and idle privacy screen.
import { db, auth, signOut, addDoc, collection, serverTimestamp } from './config.js';
import { EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, GoogleAuthProvider } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
export const hospitalOf = me => (me && me.hospitalId) || 'miracardiac';
export const hospitalName = me => (me && (me.hospitalName || me.hospitalId)) || 'MiracardiacHealth Network';
/* Every open / denied / print / status change is written to rxAccessLog (admin-readable only, immutable). */
export async function audit(me, action, code, ok = true) {
  try {
    await addDoc(collection(db, 'rxAccessLog'), {
      uid: me.uid, role: me.role, name: String(me.name || me.fullName || me.email || '').slice(0, 80),
      hospitalId: hospitalOf(me), code: String(code || '').slice(0, 8), action: String(action).slice(0, 30), ok: !!ok, at: serverTimestamp()
    });
  } catch (_) { /* never block the clinician if logging fails */ }
}
/* 5 wrong codes in 10 minutes -> 5 minute lock (slows code guessing on a shared terminal). */
const FK = 'mh_rx_fail';
const load = () => { try { return JSON.parse(localStorage.getItem(FK)) || []; } catch { return []; } };
export const lockout = {
  remaining() { const f = load().filter(t => Date.now() - t < 6e5); return f.length >= 5 ? Math.ceil((3e5 - (Date.now() - f[f.length - 1])) / 1000) : 0; },
  fail() { const f = load().filter(t => Date.now() - t < 6e5); f.push(Date.now()); try { localStorage.setItem(FK, JSON.stringify(f)); } catch (_) {} },
  reset() { try { localStorage.removeItem(FK); } catch (_) {} }
};
/* Privacy curtain after 3 min idle (or when the app was in the background > 60 s); full sign-out + local data wipe after 10 min. */
export function startPrivacy({ purge = [], curtainMs = 18e4, logoutMs = 6e5 } = {}) {
  const cv = document.createElement('div');
  cv.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px;font:15px system-ui';
  cv.innerHTML = '<img src="logo-mark.png" alt="" width="84"><b style="font-size:18px">Screen locked for privacy</b><span style="opacity:.8">Patient information is hidden.<br>Tap anywhere to continue.</span>';
  document.body.appendChild(cv);
  let t1, t2, hiddenAt = 0;
  const wipe = () => purge.forEach(k => { try { localStorage.removeItem(k); } catch (_) {} });
  const arm = () => { clearTimeout(t1); clearTimeout(t2); t1 = setTimeout(() => { cv.style.display = 'flex'; }, curtainMs);
    t2 = setTimeout(async () => { wipe(); try { await signOut(auth); } catch (_) {} location.replace('Login.html'); }, logoutMs); };
  cv.addEventListener('pointerdown', () => { cv.style.display = 'none'; arm(); });
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => { if (cv.style.display === 'none') arm(); }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 6e4) cv.style.display = 'flex'; });
  arm();
}

/* Re-check identity before opening prescription records (protects a phone or computer left unlocked). Valid for 10 minutes. */
const UK = 'mh_rx_unlock';
const askPassword = () => new Promise(res => {
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#000b;display:flex;align-items:center;justify-content:center;padding:20px';
  o.innerHTML = '<form style="background:#fff;color:#0f172a;border-radius:16px;padding:20px;max-width:360px;width:100%;font:16px system-ui"><b>Confirm it is you</b><p style="margin:.4rem 0 .8rem;font-size:14px">Enter your password to open prescription records.</p><input type="password" autocomplete="current-password" required style="width:100%;padding:12px;border:2px solid #cbd5e1;border-radius:10px;font-size:16px"><div style="display:flex;gap:8px;margin-top:12px"><button type="button" style="flex:1;padding:12px;border:0;border-radius:10px;background:#e2e8f0">Cancel</button><button style="flex:1;padding:12px;border:0;border-radius:10px;background:#0d9488;color:#fff;font-weight:700">Confirm</button></div></form>';
  document.body.appendChild(o);
  const f = o.firstChild, i = f.querySelector('input'); i.focus();
  const done = v => { o.remove(); res(v); };
  f.querySelector('button[type=button]').onclick = () => done(null);
  f.onsubmit = e => { e.preventDefault(); done(i.value); };
});
export async function confirmIdentity() {
  if (Date.now() - (+sessionStorage.getItem(UK) || 0) < 6e5) return true;
  const u = auth.currentUser; if (!u) return false;
  try {
    if (u.providerData.some(p => p.providerId === 'password')) {
      const pw = await askPassword(); if (!pw) return false;
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw));
    } else await reauthenticateWithPopup(u, new GoogleAuthProvider());
    sessionStorage.setItem(UK, String(Date.now()));
    return true;
  } catch (_) { return false; }
}
