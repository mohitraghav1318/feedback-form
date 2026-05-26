# Farewell Feedback

A light themed Bollywood farewell feedback app built with React, Vite, and Firebase Realtime Database.

## Setup

1. Create a Firebase project.
2. Enable Realtime Database.
3. Copy `.env.example` to `.env`.
4. Add your Firebase web app config values to `.env`, including `VITE_FIREBASE_DATABASE_URL`.
5. Run:

```bash
npm install
npm run dev
```

## Firebase Data Path

Responses are saved under the `feedbackResponses` node with each user's name and feedback details.

If submitting the form fails with a Realtime Database disabled or permission error, open Firebase Console, choose your project, go to **Build > Realtime Database**, create the database, copy its database URL into `.env`, and restart Vite.

## Realtime Database Rules For Local Testing

The admin passcode in this demo only hides the admin screen in the UI. It does not authenticate with Firebase, so Realtime Database rules can still block syncing. For a quick local test, you can use permissive rules like this, then replace them before production:

```js
{
  "rules": {
    "feedbackResponses": {
      ".read": true,
      ".write": true,
      ".indexOn": ["createdAtMillis"]
    }
  }
}
```

## Before Production

- Replace the demo admin passcode with Firebase Authentication and custom claims for admins.
- Lock Realtime Database rules so public users can only create feedback and only admins can read responses.
- Add App Check to reduce abuse from unknown clients.
- Add spam protection or rate limiting with Cloud Functions if the form will be public.
- Review every public `VITE_` value. Firebase config can be public, but secrets must never be stored in Vite env files.
- Add a privacy notice telling users what feedback you collect and who can view it.
- Enable hosting over HTTPS, such as Firebase Hosting, Vercel, or Netlify.
- Test on mobile devices, slow connections, and with empty Realtime Database data.
# feedback-form
