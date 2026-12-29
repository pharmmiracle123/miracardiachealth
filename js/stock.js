// Deducts dispensed medicines from stock (name must match; earliest unexpired batch first).
import {increment} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {db,doc,getDoc,getDocs,collection,query,where,updateDoc,toast} from './ops.js?v=39';
export async function deductStock(billCode) {
  try {
    const r = (await getDoc(doc(db,'pharmacyRecords',billCode))).data();
    const all = (await getDocs(query(collection(db,'stock'),where('hospitalId','==',r.hospitalId)))).docs;
    const today = new Date().toLocaleDateString('en-CA'), missed = [];
    for (const i of r.items) {
      let need = i.qty;
      const lots = all.filter((d) => d.data().name.toLowerCase() === i.name.toLowerCase() && d.data().qty > 0 && !(d.data().expiry < today)).sort((a,b) => a.data().expiry.localeCompare(b.data().expiry));
      for (const d of lots) { const n = Math.min(need, d.data().qty); if (n) await updateDoc(d.ref, {qty: increment(-n)}); need -= n; }
      if (need > 0) missed.push(i.name);
    }
    if (missed.length) toast('Check stock manually: ' + missed.join(', '), 'err');
  } catch (e) { toast('Stock was not updated. Adjust it manually.', 'err'); }
}
