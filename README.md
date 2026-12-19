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

## Prescription privacy & security
- Hospital scoping: users/{uid}.hospitalId (set only by admin in admin-security.html). Doctors/pharmacists open prescriptions only from their own hospital; no ID = the MiracardiacHealth network. Admin opens all.
- Rx codes: stamped with hospitalId and a 30-day expiry (rules cap 90 days); issued/revoked prescriptions are locked (admin can reopen/revoke); handledBy/handledAt are server-enforced.
- rxAccessLog: immutable audit trail (open, denied, print, copy, status). Admin-only read in admin-security.html.
- Staff cannot edit their own hospitalId/hospitalName/role/status (rules). Publish firestore.rules after deploying.
- Client: 5 wrong codes = 5 minute lock-out, privacy screen after 3 min idle, auto sign-out + local data wipe after 10 min, viewer stamp on every sheet/print, no patient names kept on device.


## Permanent prescription records (kept for years) - staff only
- Each prescription is saved twice: `rxCodes/{code}` (pharmacy dispensing, expires after 30 days) and `prescriptions/{code}` (permanent record, no expiry).
- **Patients can NOT open prescriptions** (no patient screen, no patient link, rules deny it). Access: the prescribing doctor, doctors of the same hospital (`users/{uid}.hospitalId`), the Pharmacist Desk of the same hospital (opens one record by typing its code, as a read-only "reference copy" after the 30 days), and admins.
- Doctors: `rx.html` -> "Open prescription history" (asks for the password again) lists the whole hospital's records by year with search. Older prescriptions are copied into the permanent records automatically.
- Security: hospital scoping in Firestore rules, no listing for pharmacists, no edits or deletes (admin corrections only), password re-check before history, audit log of every open/view/print (`rxAccessLog`, admin-only), lock-out after 5 wrong codes or passwords, privacy screen after 3 min idle and auto sign-out after 10 min, generic error messages (no hint whether a code or email exists).
- Sign-in page: email + password (and Google). Existing roles are never changed at sign-in.
- Do NOT enable a Firestore TTL policy on `prescriptions`. Schedule Firestore exports for backup.
- Hospitals: set `hospitalId` for each staff account only in admin-security.html. Prefer one login per staff member (same hospitalId) so the audit log shows who opened what; a shared hospital email/password works but cannot tell staff apart.

## Pharmacist access list (admin-security.html)
- Admin pastes or uploads pharmacist Gmail addresses (and optionally the hospital). They are stored in `staffInvites/{email}`.
- When that person taps **Continue with Google** with the same address, their account becomes a pharmacist (active, with the hospital) and they land on the Pharmacist Desk. Already-registered patient accounts on the list are upgraded at their next Google sign-in.
- Only a Google-verified email can claim a spot, so nobody can claim it by typing someone else's email. For pharmacists who must use email + password, use Admin -> Add Staff Account instead.
- Removing an email stops new claims only; suspend an existing pharmacist in Admin -> Users.
