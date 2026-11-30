# Google sign-in

The web client uses Google Identity Services to obtain an ID token. The Django API verifies the token signature, expiry, issuer, and audience before it creates a first-party session. The browser never stores a provider token after sign-in.

## Configure the app

1. Create a **Web application** OAuth client in Google Cloud and complete the Google consent-screen setup.
2. Add each application origin (for local development, `http://localhost:3000` and/or `http://127.0.0.1:3000`) to **Authorized JavaScript origins**.
3. Set the same Web client ID in both `GOOGLE_OAUTH_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. The client ID is public; no OAuth client secret is used by this ID-token flow.
4. Apply the identity migration before deploying the backend.

For Docker Compose, the frontend receives `NEXT_PUBLIC_GOOGLE_CLIENT_ID` from the root `.env`; the backend reads `GOOGLE_OAUTH_CLIENT_ID` from that same file. For a standalone Next.js dev server, provide `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the frontend process environment or its local Next.js environment file.

The sign-in endpoint uses the same CSRF-protected, HttpOnly session model and existing MFA step as password sign-in. A new Google identity gets a new organization. An existing password account is not silently linked by matching email; use its password sign-in until an explicit account-linking flow is available.

Google ID token verification follows [Google's server-side verification guidance](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
