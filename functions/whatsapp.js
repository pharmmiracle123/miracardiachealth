// Forwards each patient chat message to the doctor's WhatsApp (WhatsApp Business Cloud API).
const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");

// Numbers for the built-in doctors. Registered doctors are read from the "doctors" collection.
const FIXED = {
  "onyekamiracle08@gmail.com": "+2347017905577",
  "rtiminimi@gmail.com": "+2347034709965"
};

const intl = (p) => String(p || "").replace(/\D/g, "").replace(/^0/, "234");
const clean = (t) => String(t || "").replace(/\s+/g, " ").trim().slice(0, 700);

exports.forwardToDoctorWhatsApp = functions
  .runWith({ secrets: ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID"] })
  .firestore.document("consultations/{cid}/messages/{mid}")
  .onCreate(async (snap, ctx) => {
    const m = snap.data();
    const c = (await admin.firestore().doc("consultations/" + ctx.params.cid).get()).data();
    if (!c || m.senderId !== c.patientId || m.type === "auto" || m.senderRole === "system") return null;

    const email = String(c.doctorEmail || "").toLowerCase();
    let phone = FIXED[email];
    if (!phone) {
      const q = await admin.firestore().collection("doctors").where("email", "==", email).limit(1).get();
      phone = q.empty ? "" : q.docs[0].data().phone;
    }
    if (!phone) return null;

    const res = await fetch(`https://graph.facebook.com/v23.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.WHATSAPP_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to: intl(phone), type: "template",
        template: { name: "patient_message", language: { code: "en" }, components: [{ type: "body", parameters: [
          { type: "text", text: clean(c.patientName) || "Patient" },
          { type: "text", text: clean(m.text) || "Sent an attachment" }
        ] }] }
      })
    });
    if (!res.ok) console.error("WhatsApp send failed", res.status, await res.text());
    return null;
  });
