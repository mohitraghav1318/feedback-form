# Farewell Feedback

A light themed Bollywood farewell feedback app built with React, Vite, and Firebase Firestore.

## Setup

1. Create a Firebase project.
2. Enable Firestore Database.
3. Copy `.env.example` to `.env`.
4. Add your Firebase web app config values to `.env`.
5. Run:

```bash
npm install
npm run dev
```

## Firebase Collection

Responses are saved in the `feedbackResponses` collection with each user's name and feedback details.

## Before Production

- Replace the demo admin passcode with Firebase Authentication and custom claims for admins.
- Lock Firestore rules so public users can only create feedback and only admins can read responses.
- Add App Check to reduce abuse from unknown clients.
- Add spam protection or rate limiting with Cloud Functions if the form will be public.
- Review every public `VITE_` value. Firebase config can be public, but secrets must never be stored in Vite env files.
- Add a privacy notice telling users what feedback you collect and who can view it.
- Enable hosting over HTTPS, such as Firebase Hosting, Vercel, or Netlify.
- Test on mobile devices, slow connections, and with empty Firestore data.
# feedback-form
