# Clinical Reasoning Assistant

A clinician-facing, documentation-first clinical reasoning support workflow.

The application accepts anonymized clinical notes and produces:

- a ranked differential with concise rationale
- red flags and suggested next checks
- missing information to clarify
- an editable clinical note
- an editable referral letter

The application is assistive only. It does not diagnose, prescribe, or replace
clinical judgment. Do not enter patient-identifiable information.

## Local Setup

1. Copy `.env.example` values into `.env.local`.
2. Create a Clerk application and configure Google and email verification.
3. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
4. Set `OPENAI_API_KEY` to a server-side OpenAI project key. Never expose it
   through a `NEXT_PUBLIC_` variable or commit it to the repository.
5. Optionally set `OPENAI_MODEL` (defaults to `gpt-5.6-terra`).
6. Keep `OLLAMA_ENABLED=false` when using OpenAI.
7. For any deployment, create an Upstash Redis database and set
   `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. See Usage limits.
8. Start the app:

```bash
npm run dev
```

## Usage limits

Each user can request 5 OpenAI analyses per minute and 50 per day. Change this
with `AI_LIMIT_PER_MINUTE` and `AI_LIMIT_PER_DAY`. Days reset at 00:00 UTC.

Counts are shared through Upstash Redis, keyed by a hash of the user ID. Without
Redis, or while it is unreachable, each server instance counts separately in
memory, so on serverless hosting a user can exceed the limits. The limits are per
user, so also set a monthly budget in the OpenAI dashboard.

## Safety

- Authentication is handled through Clerk.
- Clinical API routes require an authenticated Clerk session.
- Common patient identifiers are screened before AI analysis.
- OpenAI requests use `store: false`.
- The Clerk user ID is hashed before it is sent to OpenAI as a safety identifier.
- Up to 30 anonymized cases, with their analyses and edited drafts, stay in this
  browser's local storage until they are deleted. They are separated by user but
  not encrypted, so avoid shared devices.
- If no AI provider responds, the app falls back to keyword rules and says so.
  The rules never report an urgency below "urgent". Their critical-feature list
  in `lib/clinicalEngine.ts` needs clinical review before real-world use.

## Verification

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm audit --omit=dev
```
