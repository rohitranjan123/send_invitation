# Invite Studio

Animated video invitations (like myinvitation.io), built from free, code-generated layers.

## Run it locally

```bash
npm install
npm run dev
```

`npm run dev` starts three processes:

| Process | Address | What it is |
| --- | --- | --- |
| Website (Next.js) | http://localhost:3000 | Pages and the editor; forwards every `/api/*` request to the API |
| API (Fastify) | http://127.0.0.1:4000 | All backend routes, in `src/server/routes` (one file per path) |
| Render worker | none | Turns exports into MP4s and PDFs (`scripts/render-worker.mjs`) |

Run them separately with `npm run dev:web`, `npm run api` and `npm run worker`.

**Nothing needs buying to run locally.** Without keys in `.env.local` (see `.env.example`):

- **Payments** open a mock payment sheet (UPI, card, netbanking, wallet, success or failure). No money moves.
- **WhatsApp, SMS and email** messages (sign-in codes, receipts, reminders, RSVP alerts) go to the development inbox at http://localhost:3000/dev/inbox.
- **Data** is stored in `data/` (JSON files, git-ignored) and files in `data/uploads`.

**End-to-end test:** with `npm run dev` running, `npm run e2e` signs in, edits, pays, renders and downloads a video, publishes the live invite, RSVPs as a guest and checks the host dashboard and inbox, using your installed Chrome. Add `SHOTS=./e2e-shots` to save a screenshot of every step, or `HEADED=1` to watch it.

**Checks:** `npm run check` runs the type check, lint and a production build (in `.next-check`, so it never disturbs a running dev server).

The first export downloads Chrome Headless Shell (~90 MB) into `node_modules/.remotion`. Finished videos land in `.renders/` (git-ignored). `npm run remotion:studio` opens Remotion Studio for frame-by-frame work.

## Legal pages

`/terms`, `/privacy` and `/refunds` use the business details in `src/lib/legal.ts`. Replace the bracketed placeholders and have a lawyer review before launch.

## How it fits together

| Piece | Where |
| --- | --- |
| Template schema (zod): fields, timed scenes, layers, `{{field}}` placeholders and filters | `src/remotion/schema.ts`, `src/remotion/interpolate.ts` |
| Templates as JSON | `src/remotion/templates/*.json` (register in `templates/index.ts`) |
| Composition: scenes, cross-fades, camera drift/zoom, parallax by `depth` | `src/remotion/InvitationComposition.tsx` |
| Layers: background, ornament, image (PNG/SVG), particles, text with animations | `src/remotion/layers.tsx` |
| Code-generated SVG ornaments (mandala, arch, corners, paisley, bells, divider, frame) | `src/remotion/ornaments.tsx` |
| Google Fonts incl. Devanagari | `src/remotion/fonts.ts` |
| Editor: auto-generated form + live Remotion Player | `src/components/editor/`, `src/app/editor/[templateId]` |
| Export: API queues a job, worker renders it | `src/app/api/render`, `src/lib/render/jobs.ts`, `scripts/render-worker.mjs` |

### Placeholders

Any string in a template can use `{{fieldKey}}` or `{{fieldKey|filter}}`. Filters: `upper`, `lower`,
`longDate` (Sunday, 14 February 2027), `dotDate` (14 · 02 · 2027), `weekday`, `time12` (7:30 PM), `initial`.

### Why a separate worker

Rendering pins the CPU, so it stays out of the web server. Also, on macOS headless Chrome crashes
(`icudtl.dat not found in bundle`) when launched as a child of the Next.js dev server, while it works
fine from a sibling process. The file queue in `.renders/queue` can later be swapped for Redis/BullMQ.

## Slides, languages and fonts

An invite is a list of slides (`src/remotion/slides.ts`). Each slide has a type (Invocation, Couple,
Event, Save the date, Blessings, RSVP) and, for events, an event (Haldi, Mehendi, Sangeet, Wedding,
Reception, Engagement, Tilak, Baraat, Cocktail, Custom). Each type declares its fields and character limits.
Templates provide one layout per slide type (`layouts` in the template JSON) and the slides a new invite
starts with (`defaultSlides`). `src/remotion/build.ts` turns slides into scenes.

- Languages (`src/remotion/i18n.ts`): English, Hindi, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada,
  Malayalam, Punjabi, Odia, Urdu (right to left). Layouts use `{{t.saveTheDate}}`-style phrases; dates
  and times are formatted in the language. Fields the user hasn't typed follow the language.
  **The translations need a native-speaker review before launch.**
- Font families (`src/remotion/fonts.ts`): text layers use roles (`script`, `heading`, `body`, `accent`);
  the invite's font set fills them, with sets per language. Fonts load only when used.
- Text auto-fits: each text layer shrinks until it fits `maxLines` (estimated from glyph widths, so the
  preview and the export match).
- Voice typing uses the browser's speech recognition in the invite's language (Chrome sends audio to
  Google; Safari can transcribe on the device; Firefox has none).

## Occasions, PDF and the home page

- Occasions (`src/remotion/occasions.ts`): 11 groups and 34 events (wedding functions, birthday, baby, griha
  pravesh, inauguration, puja and religious, anniversary, retirement and farewell, festivals, get-togethers).
  The occasion sets the event dropdown order and how names work (a couple, or a name and a subtitle).
- Templates declare `formats` (video, pdf) and `occasions`; the home page filters on both.
- PDF export renders one still per slide (`renderStill`, 1620 × 2880 JPEG) and joins them with pdf-lib.
  Text in the PDF is part of the image, so it is not selectable.

## Growth funnel (phase 1)

- `/start`: guided start (occasion, names and date, then designs playing with the visitor's own names). It
  saves a draft to localStorage and opens the editor with it; the editor autosaves drafts per template.
- Watermark: previews and exports carry a "PREVIEW" watermark until a paid order unlocks the format.
- Pricing and plans: `src/lib/commerce/config.ts` (rupees, GST included).
- Checkout: `/api/checkout` creates an order (`data/orders.json`, git-ignored). With `RAZORPAY_KEY_ID` and
  `RAZORPAY_KEY_SECRET` set it uses Razorpay Checkout and verifies the signature; without them, development
  offers a clearly labelled test payment. Production refuses to sell until keys are set.
- Videos export as HD 1080p plus a 720p WhatsApp copy (`?variant=whatsapp`).
- WhatsApp help: set `NEXT_PUBLIC_WHATSAPP_NUMBER` (e.g. 919876543210).
- Reviews: only paid buyers can review; reviews show on the home page after approval at `/admin/reviews`
  (add a login before launch). Nothing is shown until real reviews exist.

## Growth funnel (phase 2)

- Photos: Setup → Photo uploads to `/api/photos` (resized, metadata stripped) and adds a Photo slide. "Remove
  background" runs MediaPipe selfie segmentation in the browser (Apache 2.0; model loads from Google's CDN).
- Drafts: Share saves the project to `data/drafts/<id>.json`; `/d/<id>` opens a copy in the editor.
- Leads: "Send me this link" (explicit consent) → `data/leads.json`.
- Automation (`scripts/automation.mjs`, runs in the worker each minute): draft link now, reminder at 24 h,
  21 and 3 days before the event, thank-you the day after (if bought). Stops on purchase or opt-out
  (`/api/leads/unsubscribe`). Email sends with `RESEND_API_KEY` + `EMAIL_FROM`; WhatsApp stays queued until a
  WhatsApp Business API provider with approved templates is connected.
- Tracking: first-party anonymous events to `data/events.jsonl` (no cookies). Dashboard: `/admin/growth`.
- Admin pages (`/admin/*`) have no login yet: add one before deploying.

## Living invite (phase 3)

Any paid order unlocks a live invite page, created from the editor's download dialog ("Create my invite link").

- `/i/<slug>`: the video (played in the browser, no watermark), countdown, every function with directions and calendar links, and RSVP. `?to=Name` greets the guest by name in the video and on the page.
- `/i/<slug>/manage?key=…`: the host's private page with replies, headcount per function, CSV download, event-day updates shown at the top of the guest page, personal links from a pasted guest list, and an open/closed switch for RSVPs.
- `/review/<draftId>`: family review room for a shared draft. Comments and approvals show in the editor's Share dialog.
- Data lives in `data/invites`, `data/rsvps` and `data/feedback` (not committed). The manage key is the only protection, so add accounts before launch.
- Server code must not import `src/remotion/fonts.ts` (it loads Remotion, which breaks route handlers). Font sets live in `src/remotion/font-sets.ts` for that reason.

## After the celebration (phase 4)

- **Photo album** `/i/<slug>/album`: guests add photos (shrunk in the browser to 2400 px, then stored as 2000 px WebP plus a thumbnail, with location data removed). The host hides or deletes photos and can close the album. Files: `data/albums`, `data/uploads/album`.
- **Thank-you messages**: the host dashboard writes a personal WhatsApp thank-you, with the album link, for every guest who said yes and left a number.
- **Remind us next year**: with consent, one message two weeks before the first anniversary or next birthday, linking to `/start?occasion=…`. Stored in `data/reminders.json` and sent by `scripts/automation.mjs` (step `next_year_14d`). The usual unsubscribe link stops it.
- **Referrals** (`src/lib/commerce/referrals.ts`): every live invite gets a public code. The guest page footer and the host's share link use `/start?ref=CODE`. Friends get `REFERRAL.friendDiscount` off and the family earns `REFERRAL.referrerCredit` per purchase. Credit is held for 30 minutes while a checkout is open and spent when it's paid. An order fully covered by credit is marked paid with provider `credit`. Wallets live in `data/referrals.json`.
- **Made for you** `/done-for-you`: request form (no payment up front), listed at `/admin/requests` with status and notes. Promises come from `DONE_FOR_YOU` in `src/lib/commerce/config.ts`.

## Prop library

`npm run props:build` generates about 4,000 recolourable SVG props (mandalas, rangoli, corners, frames,
borders, dividers, arches, torans, hangings, paisleys, text frames, icons) into `public/props/svg`, plus
`public/props/manifest.json` with tags, events, layer role and provenance. Output is deterministic, so ids
stay stable; the files are git-ignored and rebuilt automatically before `npm run dev` if missing.

- Colours are CSS variables (`--metal`, `--primary`, `--accent`, `--soft`), so any theme recolours any prop.
- Review at http://localhost:3000/admin/props: arrows to move, `A` approve, `X` reject, `U` undo,
  `Shift+A` approve the page. Decisions are saved in `data/props-review.json` (commit this file).
- Templates use a `prop` layer with either `"prop": "<id>"` or a `"query"` (category, tags, event).
  The server picks a non-rejected match and inlines it (`src/lib/props/resolve.ts`). Picks are stable:
  reviewing other props never changes them. See `src/remotion/templates/haldi-hues.json`.
- Generators live in `scripts/props/`.

## Music

- The library currently holds 21 Pixabay tracks imported through `music-inbox/`. `npm run music:build` can
  also compose 57 original tracks (about 4 minutes) in 10 styles: shehnai, sitar,
  bansuri, santoor, dhol, mehendi folk, reception lounge, birthday, lullaby, Diwali. They are synthesised
  in code (`scripts/music/`), so they are owned outright. Output: `public/music/tracks/*.mp3` and
  `public/music/library.json` (events, moods, raga, tempo, waveform peaks, source and licence).
- `npm run music:import` adds tracks you downloaded yourself from `music-inbox/` (see its README).
  Every file needs a source URL and licence in `music-inbox/tracks.csv` or it is skipped.
- In the editor: pick a track by event and mood, drag the selection on the waveform to trim, set fades
  and volume. Shorter selections repeat. Customers can upload their own song after confirming they hold
  the rights; uploads go to `data/uploads/music` and are served from `/api/music/uploads`.
- The export mixes the music in; the renderer fetches it from this server, so the dev server must be up.
- Film or label songs (T-Series, Saregama, Zee Music…) need paid licences from the label plus IPRS/PPL.

## Licences

- **Remotion** is free for individuals and companies of up to 3 people; larger companies need a paid
  company licence (https://remotion.dev/license).
- Fonts are Google Fonts under the SIL Open Font License (free for commercial use).
- All ornaments are generated in code, so there are no third-party art files.
