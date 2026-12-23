# WhatsApp delivery setup
1. In Meta for Developers, create a Business app, add WhatsApp and register a sending number.
2. In WhatsApp Manager create a Utility template named `patient_message`, language English (en):
   `New message from {{1}} on MiracardiacHealth: {{2}} . Open the app to reply.`
3. Get a permanent access token and the Phone Number ID.
4. Firebase must be on the Blaze plan. Then run:
   firebase functions:secrets:set WHATSAPP_TOKEN
   firebase functions:secrets:set WHATSAPP_PHONE_ID
   cd functions && npm install && cd ..
   firebase deploy --only functions:forwardToDoctorWhatsApp --project YOUR_PROJECT_ID
