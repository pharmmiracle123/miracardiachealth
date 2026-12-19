# MiracardiacHealth – App build (app-only)
Host this folder on its own (HTTPS), separate from the marketing website.

Flow: index.html (install page, first screen) -> home.html (app home) -> doctors.html, appointments.html, contact-doctor.html,
pharmacy-search.html, student-hub.html, mbbs-quiz.html, counseling.html, emergency.html, Dashboard.html, admin.html, hms-hub.html, ...

- Opened in a browser: users see the install page first (Android install / APK, iPhone steps, desktop). "Continue in browser" is the only way past it.
- Opened as an installed app: goes straight to home.html (manifest start_url).
- home.html shows Staff tools (HMS Hub, Admin) only to staff/admin accounts.
- Same Firebase project, rules and functions as before (firestore.rules, storage.rules, functions/).
- Add this app's domain in Firebase > Authentication > Authorized domains; update .well-known/assetlinks.json if the TWA/APK domain changes.

## Pharmacist Desk (pharmacist-desk.html)
Roles: pharmacist, admin (full) · doctor (calculators only).
- Prescription: enter the 6-character code -> watermarked MIRACARDIAC prescription sheet, tap-to-zoom prescription image (zoom / rotate / save), print or save PDF, copy Rx text, set Pending/Issued + out-of-stock notes (uses the existing rxCodes rules).
- Compounding: batch weigh-out with overage, dilution C1V1=C2V2, strength converter (% / mg/mL / ratio / ppm), alligation, weight-based paediatric dose with max-dose cap, IV rate and drip, reconstitution, USP <795> beyond-use date.
- Worksheet: compounding record + patient label with watermark, printable.
- Recent: codes opened on this device (stored locally only).
No new Firestore collections or rule changes are needed.

## Doctor profiles (admin-prices.html)
Admins can set each doctor's price AND profile photo. Photos are stored at settings/photo-<key> (public read, admin write, already allowed by your rules) and show on the app home and the Doctors page for everyone.
Default picture = the picture linked to the doctor's e-mail (Gravatar); doctors without one show their emoji.
