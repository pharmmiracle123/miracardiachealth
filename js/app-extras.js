// Live notifications, install button, quick menu and photo banner
import { auth, db, onAuthStateChanged, collection, query, where, onSnapshot, doc, getDoc } from './config.js';

const ADMINS = ['onyekamiracle08@gmail.com','onyekaudechukwum@gmail.com','onyekamiracle08@yahoo.com','onyekaudechukwum@yahoo.com','admin@miracardiachealth.com'];
const page = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
const pill = 'position:fixed;right:12px;z-index:99999;border:0;border-radius:99px;padding:11px 16px;font:700 13px system-ui;color:#fff;box-shadow:0 6px 20px #0004;';

async function notify(title, body, url) {
  const card = el('div', 'position:fixed;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;max-width:420px;margin:auto;z-index:2147483600;background:#fff;color:#0f172a;border-left:5px solid #0d9488;border-radius:16px;padding:12px 16px;box-shadow:0 10px 30px #0004;font:14px system-ui;cursor:pointer');
  card.append(el('b', 'display:block', title), el('span', '', body));
  card.onclick = () => location.href = url;
  document.body.append(card); setTimeout(() => card.remove(), 6000);
  navigator.vibrate?.([150, 80, 150]);
  if (window.Notification?.permission === 'granted') {
    const reg = await navigator.serviceWorker?.ready;
    reg?.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url } });
  }
}

let subs = [];
function watch(q, handle) {
  subs.push(onSnapshot(q, s => s.docs.forEach(d => handle(d.id, d.data())), e => console.warn('notify', e.code)));
}
// Alerts once for each new state of a record
function once(key, value, fire) {
  if (get(key) === value) return;
  set(key, value); fire();
}

onAuthStateChanged(auth, async user => {
  subs.forEach(f => f()); subs = [];
  if (!user) return;
  const me = user.uid, since = Number(get('mh-since-' + me)) || Date.now();
  set('mh-since-' + me, since);
  const fresh = t => (t?.toMillis?.() || 0) > since;

  const chat = (url, from) => (id, c) => {
    if (!fresh(c.updatedAt) || !c.lastSenderId || c.lastSenderId === me) return;
    once(`mh-c-${me}-${id}`, `${c.updatedAt.toMillis()}`.slice(0, -4) + c.lastMessage,
      () => notify(from(c), c.lastMessage || 'New message', url));
  };
  watch(query(collection(db, 'consultations'), where('patientId', '==', me)), chat('contact-doctor.html', () => '💬 Message from your doctor'));
  if (user.email) watch(query(collection(db, 'consultations'), where('doctorEmail', '==', user.email)), chat('doctor-inbox.html', c => '💬 ' + (c.patientName || 'Patient')));

  watch(query(collection(db, 'studentPurchases'), where('userId', '==', me)), (id, p) => {
    if (p.status === 'approved') once(`mh-a-${id}`, 'approved', () => notify('✅ Payment approved', `${p.courseTitle || 'Your course'} is now unlocked`, 'student-hub.html'));
  });

  let admin = ADMINS.includes((user.email || '').toLowerCase());
  if (!admin) admin = (await getDoc(doc(db, 'users', me)).catch(() => null))?.data()?.role === 'admin';
  if (admin) watch(query(collection(db, 'studentPurchases'), where('status', '==', 'paid_pending')), (id, p) =>
    once(`mh-p-${id}`, 'pending', () => notify('💰 Payment to approve', `${p.userName || p.userEmail || 'A student'} · ${p.courseTitle || ''} · ₦${p.amount || 0}`, 'admin.html')));
});

// Turn on alerts (phones require a tap)
if (window.Notification?.permission === 'default') {
  const b = el('button', pill + 'bottom:86px;background:#0d9488', '🔔 Turn on alerts');
  b.onclick = async () => { await Notification.requestPermission(); b.remove(); };
  document.body.append(b);
}

// Friendly home screens
if (['', 'index.html', 'Dashboard.html', 'student-hub.html'].includes(page)) {
  const study = page === 'student-hub.html';
  const img = el('img', 'display:block;width:calc(100% - 24px);max-width:600px;border-radius:20px;margin:12px auto;' + (study ? 'height:160px;object-fit:cover' : 'height:auto;box-shadow:0 10px 28px #0003;cursor:pointer'));
  img.alt = study ? '' : 'MiraCardiac: Save time, save stress. Consult a specialist doctor online.';
  img.onerror = () => img.remove();
  img.src = study ? 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900&q=75' : 'images/hero-design.jpg';
  if (!study) img.onclick = () => location.href = 'contact-doctor.html';
  (document.querySelector('main') || document.body).prepend(img);

  const nav = el('nav', 'position:fixed;left:0;right:0;bottom:0;z-index:99998;display:flex;background:#fff;border-top:1px solid #e2e8f0;padding:6px 0 calc(6px + env(safe-area-inset-bottom))');
  [['🏠','Home','Dashboard.html'],['👨‍⚕️','Doctors','doctors.html'],['💬','Chat','contact-doctor.html'],['🎓','Study','student-hub.html'],['🚨','SOS','emergency.html']].forEach(([i, t, u]) => {
    const a = el('a', 'flex:1;text-align:center;text-decoration:none;font:600 11px system-ui;color:' + (u === page ? '#0d9488' : '#475569'));
    a.href = u; a.append(el('div', 'font-size:21px', i), t); nav.append(a);
  });
  document.body.append(nav); document.body.style.paddingBottom = '80px';
}
