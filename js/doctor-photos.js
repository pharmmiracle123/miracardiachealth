// Doctor profile pictures. Default = the picture linked to the doctor's e-mail address (Gravatar);
// an admin can override it from admin-prices.html. Overrides live in Firestore: settings/photo-<pkey> (public read, admin write).
import { doc, getDoc } from './config.js';
import { pkey } from './doctors-list.js';
export { pkey };
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function emailPicture(email, size = 256) {
  try { return 'https://gravatar.com/avatar/' + await sha256(String(email || '').trim().toLowerCase()) + '?s=' + size + '&d=404'; } catch (_) { return ''; }
}
// -> { [pkey]: { custom: boolean, url: string } }
export async function loadDoctorPhotos(db, list) {
  const out = {};
  await Promise.all(list.map(async d => {
    const k = pkey(d); let url = '';
    try { const s = await getDoc(doc(db, 'settings', 'photo-' + k)); if (s.exists()) url = s.data().photo || ''; } catch (_) {}
    out[k] = { custom: !!url, url: url || await emailPicture(d.email) };
  }));
  return out;
}
// <img> that quietly falls back to the emoji when the e-mail has no picture
export function avatarHtml(d, map) {
  const p = map && map[pkey(d)], fb = d.emoji || '👨‍⚕️';
  if (!p || !p.url) return fb;
  return `<img src="${p.url.replace(/"/g, '')}" alt="" loading="lazy" data-fb="${fb}" onerror="this.replaceWith(document.createTextNode(this.dataset.fb))" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`;
}
