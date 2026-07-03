# GetCertified — Certification Quiz Platform

A React + Firebase app for practising and taking timed certification exams.
Learners browse a catalog of certifications, run practice sessions or timed
exams, review answers with explanations, bookmark questions, and track
progress (streaks, achievements, analytics). Admins author and publish
certifications, sections, and questions from an in-app dashboard.

## Tech stack

- **React 19** + **TypeScript**, **Vite 6** build
- **MUI** (primary UI) + **Tailwind v4** (utilities), **framer-motion**
- **Firebase**: Auth (Google / GitHub), Firestore, Storage
- **TanStack Query** (server state), **Zustand** (UI state), **react-hook-form** + **zod**
- **Monaco** (code-snippet questions), **@hello-pangea/dnd** (drag-drop)

## Getting started

```bash
npm install
cp .env.example .env   # fill in values (see below)
npm run dev            # http://localhost:3000
```

Scripts: `npm run dev` · `npm run build` · `npm run preview` · `npm run lint` (tsc typecheck) · `npm test` (Vitest).

## Environment variables

All config is read from `VITE_*` env vars (see `.env.example`). If they are
absent, `src/firebase/config.ts` falls back to `firebase-applet-config.json`.

| Var | Purpose |
|---|---|
| `VITE_FIREBASE_API_KEY` … `VITE_FIREBASE_APP_ID` | Firebase web app config |
| `VITE_FIREBASE_DATABASE_ID` | Optional non-default Firestore database id |
| `VITE_ADMIN_EMAILS` | Comma-separated admin emails (client-side admin UI gate) |

## Admin access

Admin is granted two ways and **both must agree**:

1. **Client UI gate** — `VITE_ADMIN_EMAILS` (matched against the signed-in
   user's email) unlocks the `/admin` route.
2. **Firestore rules** — `firestore.rules` `isAdmin()` hardcodes the admin
   email list (rules cannot read env). Keep this list in sync with
   `VITE_ADMIN_EMAILS`, or admin writes will be rejected by the server.

## Data model (Firestore)

`certifications` → `sections` → `questions` (public read, admin write);
`attempts` and `bookmarks` (owner-scoped). See `firebase-blueprint.json` and
`firestore.rules`.

## Question types

`single-choice`, `multiple-choice`, `true-false`, `fill-blank`, `drag-drop`,
`matching`, `hotspot`, `case-study`, `code-snippet`. Rendering lives in
`src/components/questions/`, scoring in `src/lib/scoring.ts`, and authoring in
`src/components/admin/`.
