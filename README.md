# Controlled Chaos

Physical-presence digital queue for hype drops (Swatch x Audemars Piguet "Royal Pop" style). Proof of concept.

## What it demonstrates

- **One-time-use QR codes**, two flavors:
  - **Posters** — HMAC-derived deterministic tokens. Pre-printable, scattered around the area as a treasure hunt. Each works exactly once.
  - **In-store screen** — opaque rotating nonce, fresh QR every ~12s or immediately on scan.
- **Strict priority queue.** Posters always outrank screen scans. Capacity split is hidden from customers — the mystery is the feature.
- **Phone-bound identity.** OTP at scan binds the queue position to a phone-number hash. One position per number per drop.
- **Live updates.** Big-screen view and personal `/me` page update in real time via SSE.
- **Staff console** to call the next person, issue paper tickets (auto last-place), and release no-shows.

## Run it

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Everything boots from memory — no DB, no env vars.

### Demo loop (record this)

1. Open `/board/AMS` in one window (big screen with rotating QR).
2. Open `/staff/AMS` in another (staff console).
3. From the landing page, scan a few "poster" QRs (or click them to simulate scans). Enter any phone number. The OTP is shown on-screen because SMS is mocked.
4. Watch positions appear live on the big screen and the staff console.
5. From `/staff/AMS`, click **Call next** to advance the queue. The called customer's `/me` page flips to green.
6. Try claiming a second time with the same phone — you get returned to your existing ticket.
7. Click **Issue paper ticket** to demo the no-smartphone fallback (goes to the back of the queue).

### Identity model (v1 → roadmap)

| Layer | v1 (this build) | Roadmap |
|---|---|---|
| Primary identity | Phone + SMS OTP (mocked) | Twilio + VoIP filter |
| Strong second factor | — | WebAuthn passkey at scan + at pickup |
| Storage | In-memory `global` map | Supabase Postgres + Realtime |
| Bot defense | — | Cloudflare Turnstile, JA4 fingerprint, pre-queue |
| Geofence | The poster QR itself | + optional store-Wi-Fi captive subnet check |

## File map

```
app/
  page.tsx                       landing + pre-generated demo posters
  board/[store]/                 big screen with rotating QR + live queue
  staff/[store]/                 staff console
  scan/poster/[store]/...        validates HMAC, redirects to /auth
  scan/screen/[store]/[nonce]/   validates nonce, redirects to /auth
  auth/[claim]/                  phone + OTP entry
  me/[ticket]/                   live position via SSE
  api/
    claim                        alt JSON entry point for scanners
    otp/verify                   verifies code, mints ticket
    screen/[store]/current       returns active screen nonce
    staff/[store]/call-next      advance queue
    staff/[store]/paper-ticket   issue last-place paper ticket
    staff/[store]/release        release no-show
    stream/[store]               SSE snapshot stream
lib/
  hmac.ts                        HMAC-SHA256 poster tokens with kid rotation
  store.ts                       in-memory state + pub/sub
  types.ts                       shared types
```

## Token URL format

```
/scan/poster/{store}/p/{kid}/{idx_b36}/{token}
   kid    = key ID (rotatable secret)
   idx    = poster index, base36
   token  = base64url(HMAC_SHA256(secret_kid, "{store}:poster:{kid}:{idx}"))[0..22]
```

Total length ~55 chars including domain. Fits comfortably in QR version 3, EC level Q.

## Known limitations (this build)

- **In-memory storage.** Restart wipes everything. Supabase swap-in is a planned follow-up.
- **SMS is mocked.** The OTP is shown on the verification page.
- **No passkey path.** OTP-only for now; passkey adds a 5–10s ceremony for users who have one enrolled (~15–25% per 2026 industry numbers).
- **No bot defense.** Cloudflare/Turnstile sits in front for production.
- **One store hardcoded** for the landing-page poster grid (`AMS`). The routes themselves are multi-store.
- **No consent UI** yet for the (eventual) fingerprint layer.

See research findings in the conversation history for the rationale behind each layer of the production architecture.
