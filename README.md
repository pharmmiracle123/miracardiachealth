# MiracardiacHealth – App build (app-only)
Host this folder on its own (HTTPS), separate from the marketing website.

Flow: index.html (splash) -> home.html (app home) -> doctors.html, appointments.html, contact-doctor.html,
pharmacy-search.html, student-hub.html, mbbs-quiz.html, counseling.html, emergency.html, Dashboard.html, admin.html, hms-hub.html, ...

- There is no install page and no install redirect. Every browser opens the app directly, so sign-in works the same on laptops and phones.
- Installing is optional: home.html shows an "Install app on this device" button (js/pwa-install.js) only where the browser allows it (Chrome, Edge, Android) and the app is not installed yet. On iPhone the button explains Share -> Add to Home Screen. manifest.json and sw.js stay because the browser needs them to offer installation.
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


## Care Flow (BHIS · Pharmacy · Lab · Surgery · Accounts · Health Information) - staff only
Hub: care-hub.html (card on the app home for staff). New staff roles (Admin -> Add Staff Account): `bhis`, `accountant`, `him` (plus existing `pharmacist`, `lab`, `surgeon`, `anaesthetist`, `doctor`). Everything is scoped by `users/{uid}.hospitalId`.
1. **BHIS Desk** (bhis.html): BHIS officer types the enrollee's BHIS number + patient details and raises a code `BH-XXXXX` (`bhisCases`). Tabs: Raise code · Cases · Patient folder. Folder lookup (by BH code, BHIS number or name) shows the care journey (Registered > Care ordered > Billed > Paid > Served), prescriptions, medicines, lab, surgery and payments, then **Confirm care received** or **Flag a concern**. BHIS can also attach a prescription code to a patient.
2. **Pharmacy** (pharmacy-unit.html): enter the doctor's prescription code, attach it to the BHIS code (`rxLinks`), write medicines + cost, raise payment code `PB-XXXXX` (`bills` + `pharmacyRecords`). Queue updates live; **Dispense** only works after Accounts marks the code Paid (enforced in firestore.rules).
3. **Accounts** (accounts.html): types the payment code (PB-/LB-/SB-), sees the **cost only** (no patient, no medicines), taps **Paid** (method + receipt no.) or **Pending**. Status appears instantly in Pharmacy / Lab / Surgery. Also: all bills, collected today, last 7 days, by unit.
4. **Laboratory** (lab-unit.html): tests + cost -> `LB-XXXXX`; results can be released only after Paid (rules).
5. **Surgery & Theatre** (surgery-unit.html): booking, theatre, cost -> `SB-XXXXX`, operation notes.
6. **Health Information** (him.html): folder register (`healthFolders`), cases still without a folder, retrieve / check out / return with movement history and 24h overdue alert, statistics (patients per day, visit types, services, folders out, % care confirmed).
Audit: `opsAudit` (admin-readable only). Bills hold cost only; medicine / test detail lives in separate collections the Accountant cannot read.

### Deploying this update
1. Replace the hosted files with this folder (the service worker is now v34, so devices refresh automatically).
2. Firebase console -> Firestore -> Rules -> paste `firestore.rules` -> Publish.
3. Authentication -> Settings -> Authorized domains: add the domain the app is hosted on (laptop sign-in fails with `auth/unauthorized-domain` otherwise).
4. Admin -> Add Staff Account for the BHIS officer, accountant and records staff, with the hospital in admin-security.html.
No Firestore indexes are required (queries use equality filters only).
