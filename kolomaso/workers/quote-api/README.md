# KoloMaso Quote API

The Cloudflare Worker owns quote mutations and sends Firebase Cloud Messaging
notifications. The browser continues to read quote documents through Firestore
listeners; it uploads attachments to Firebase Storage before asking the Worker
to create the quote.

## Local development

1. Copy the Worker secrets to `workers/quote-api/.dev.vars`:

   ```dotenv
   FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
   ```

   Keep this file local. Never commit a service-account key.

2. Set `VITE_QUOTE_API_URL=http://127.0.0.1:8787` in the web app environment.
3. Run `npm run worker:dev`.

## Deploy

1. Create a Google service account with the minimum Firestore read/write and
   Firebase Cloud Messaging send permissions required by this Worker.
2. Set the service-account JSON as a Cloudflare secret:

   ```powershell
   npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON --config workers/quote-api/wrangler.toml
   ```

3. Add the deployed web origin to `ALLOWED_ORIGINS` in the Wrangler environment.
   The local origins in `wrangler.toml` are for development only.
4. Deploy the Firestore and Storage rules with
   `firebase deploy --only firestore:rules,storage`.
5. Deploy the Firestore indexes with `firebase deploy --only firestore:indexes`.
6. Deploy with `npm run worker:deploy` and set `VITE_QUOTE_API_URL` to the
   resulting HTTPS Worker URL before building the app.
7. Generate the Android project with `npx cap add android` if the `android/`
   directory does not exist. In Firebase, add the Android app with application
   ID `com.kolomaso.app`, install its `google-services.json` under
   `android/app/`, then run `npx cap sync android`.

The Worker verifies Firebase ID tokens, performs quote and invoice writes using
Firestore REST with update-time preconditions, and places notification events
in a Firestore outbox in the same commit as the business mutation. It attempts
delivery immediately and retries pending events on its five-minute Cron
Trigger. Quote documents and responses remain readable through Firestore
listeners, but client-side writes are denied by Firestore Rules.

Push delivery targets only active device tokens registered through the Worker.
Notification payloads contain the event type and quote ID, never prescription
data or client contact details. Native push registration is currently Android-only:
the Capacitor Push Notifications plugin exposes an APNs token on iOS, not the FCM
registration token expected by this Worker.
