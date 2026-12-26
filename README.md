# Parivaar Pulse
A multilingual connection platform for family and friends, powered by Sarvam AI.

**Modules:** Family Circles, Voice Messages, Together Calendar, Keepsake Corner, Sarvam AI. These are placeholders in Phase 0.

**Stack:** Next.js (App Router), TypeScript, Tailwind, Supabase (Auth, Postgres, Storage), Sarvam AI, Vercel.

## Run locally
Needs Node 22+.
1. `npm install`, then commit `package-lock.json` and replace the `latest` versions in package.json with the installed ones.
2. `cp .env.example .env.local` and fill in all values.
3. `npm run dev`, then open http://localhost:3000
4. Checks: `npm run lint && npm run typecheck && npm run build`

## Supabase
1. Create a project. Copy the URL and publishable key into `.env.local`.
2. Apply the migrations in `supabase/migrations/` in filename order: `npx supabase init`, `npx supabase link`, `npx supabase db push` (or paste each file into the SQL editor once; don't mix the two methods).
3. The first migration creates the private `family-audio` bucket and its policies. In Storage, confirm it is **not** public.
4. In Authentication, enable Email, keep email confirmation on, and set the Site URL and redirect URLs.

Play audio with short-lived signed URLs (`createSignedUrl(path, 60)`).

## Sarvam
Put the key in `SARVAM_API_KEY` (server only). Settings are in `lib/sarvam/config.ts`; routes are in `app/api/sarvam/`.

## Vercel
Import the repository, add the three variables, deploy, then add the Vercel URL to Supabase Auth URLs.

## Open decisions for the next phase
- Writing transcripts, translations and generated audio: clients cannot update messages. Use a server-only Supabase secret key (with explicit membership checks) or narrow database functions.
- A message has one target language. Multiple receivers with different languages need a translations table.
- Invite codes are visible to members and do not expire. Add rotation or expiry before real use.

## Voice processing
`POST /api/messages/{id}/process` takes `{ "language": "hi-IN" }` from any circle member and translates into that language, caching the result. It needs `SARVAM_API_KEY` and `SUPABASE_SECRET_KEY`. Test Sarvam alone with `node --env-file=.env.local scripts/test-sarvam.mjs` (add `--voices` to check every speaker). Malayalam and Odia use an English persona.

## Together Calendar
`/dashboard/calendar/{circleId}`: availability, common-time finder, meetups and RSVPs. Times are stored as `timestamptz` and shown in the profile timezone. Only the creator can cancel a meetup.

## Keepsake Corner
`/dashboard/keepsakes/{circleId}`: written notes and saved voice messages, private or shared with the circle. Voice keepsakes reference the original message, so audio is not copied. Only the creator can edit or remove one.
