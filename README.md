<p align="center">
  <img src="public/assets/img/logo.svg" width="64" height="64" alt="">
</p>

<h1 align="center">LineRescue</h1>

<p align="center">
  <b>Find nearby factory spares.</b><br>
  A hyperlocal spare-parts finder for SME factories in Nagpur's Hingna MIDC, Butibori MIDC and MIHAN.
</p>

<p align="center">
  <a href="https://linerescue.vercel.app"><b>Live site</b></a> ·
  <a href="https://linerescue.vercel.app/app/"><b>Open the app</b></a> ·
  <a href="#try-it-in-two-minutes">Two-minute demo</a> ·
  <a href="#whats-real-and-whats-simulated">What's real</a>
</p>

<p align="center"><i>A prototype for Junction 2027 · Advantage Vidarbha.</i></p>

![LineRescue landing page](docs/screenshots/landing.png)

## The problem

When a bearing seizes or a belt snaps, a small plant's line stops, and every hour stopped is lost output. The spare is often sitting on a shelf a few kilometres away: at a dealer, or idle at a neighbouring factory. But nobody knows which shelf. Finding it means phoning around, and every dealer writes the same part differently: `SKF 6205-2RSH`, `brg 25x52 sealed`, `बेयरिंग 6205 2RS`.

## What LineRescue does

1. **Identify the requested part.** Enter a code or description. If AI is enabled, it can also read a photo of the markings.
2. **Compare nearby listings.** Exact bearing matches are listed first. Similar variants are marked **verify**. Pickup and courier estimates use sample distances.
3. **Request shelf confirmation.** A teammate in the dealer tab answers YES or NO. A YES issues a demo pickup pass with a 20-minute expiry.
4. **Record the pickup.** The app logs elapsed demo time and updates the browser's stock count.

## Try it in two minutes

You need one browser and two windows.

1. Open **[linerescue.vercel.app/app](https://linerescue.vercel.app/app/)** in two windows side by side. In the second, click **Dealer phone**.
2. In the first, search **`SKF 6205-2RSH`**. The C3 variant is shown as **Verify first**.
3. Select **Request shelf confirmation**. In the dealer window, choose **YES, on the shelf**.
4. Select **Part in hand** to record the pickup and reduce the listing by one. View the measured demo time in **Cluster dashboard**.

Other things to try:
- Search **`brg 25x52 sealed`** or **`बेयरिंग 6205 2RS`**: examples that need full designation verification.
- Pick a **sample photo** (seized bearing, snapped V-belt, burnt motor plate).
- **Add stock** → **Use a sample messy sheet** to see a messy dealer spreadsheet turned into clean listings.
- **Accuracy test** scores Part DNA on 40 messy lines.

## Screenshots

These captures show an earlier build of the prototype.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/search.png" alt="Breakdown search: decoded part, radar of nearby holders, ranked results"><br><sub><b>Breakdown search.</b> The part decoded, and holders on the radar ranked by time to hand.</sub></td>
    <td width="50%"><img src="docs/screenshots/dealer-phone.png" alt="Dealer phone receiving an urgent YES/NO ping"><br><sub><b>Dealer phone.</b> The urgent ping arrives; the dealer taps YES or NO.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/gate-pass.png" alt="Part locked at Shree Bearing House with gate pass LR-4121"><br><sub><b>Gate pass.</b> The first YES locks the part for 20 minutes.</sub></td>
    <td><img src="docs/screenshots/dashboard.png" alt="Cluster dashboard with orders, time to hand, miss map and seller reliability"><br><sub><b>Cluster dashboard.</b> Time to hand, the miss map and seller reliability.</sub></td>
  </tr>
</table>

## Features

| Feature | What it does |
|---|---|
| **Part DNA decoder** | Rules first, AI second. Reads codes, sizes, brand suffixes, Hindi and Marathi, voice and photos, and returns one canonical part with a confidence score. Anything uncertain is marked **verify**. |
| **Compatibility review** | Checks bearing designation, clearance, seals and manufacturer. Similar parts are marked **verify**. |
| **Time-to-hand ranking** | Orders holders by expected minutes until the part is in the engineer's hand, not by distance alone. |
| **Ping-to-Confirm** | A teammate confirms one listing at a time from a second tab. The demo pickup pass expires after 20 minutes. |
| **Fix-or-Fetch** | For motors, or when nothing is in stock, nearby repair shops show up too: a rewind tomorrow can beat a new motor in two days. |
| **Cluster Spares Pool** | Factories can lend idle spares to each other, with a hold amount and a replacement order. |
| **Miss map** | Every search nobody could fill is logged, so dealers can see what the cluster needs stocked. |
| **Stock sheet import** | Dealers drop in the `.xlsx` or `.csv` they already keep. Rules and AI read each row, and doubtful rows wait for a human. |
| **Accuracy test** | Scores Part DNA on 40 messy sample lines, or on your own test set, with and without the AI fallback. |

## What's real and what's simulated

| Real, working now | Simulated for the prototype |
|---|---|
| Part DNA decoding in the browser | Dealers, factories and their stock are made-up sample data (11 sellers, 27 listings) |
| Pickup estimates, compatibility review and repair options | WhatsApp is shown as a phone view; no real messages are sent |
| Claude reading messy text, stock sheets and part photos, when Claude and the shared quota service are configured | Replies are simulated when no dealer tab is connected |
| Ping, YES and gate pass between two live browser windows | Pool hold amounts, courier quotes and replacement orders are mock |
| Stock sheet import, dashboard, miss log, accuracy test | Saved orders stay in the visitor's own browser |

## How it works

### Part DNA

`src/lib/partdna.js` decodes text with rules before any AI is involved:

- **Code rules** read bearing series and bore codes with their seal suffixes, e.g. `6205`, `2RS`, `ZZ`, `2RSH`, `C3`, in any spacing or punctuation, including lines written in Devanagari.
- **Size lookup** maps bore × outer diameter × width to the code, e.g. 25 × 52 × 15 → 6205.
- **Brand names** (SKF, FAG, NBC, NTN, Timken, Fenner, Schneider and others) are recognised and kept apart from the part, so listings from different manufacturers can be flagged for review.

Text the rules can't read goes to the AI normaliser: V-belts (`B fifty two` → B-52), contactors (`LC1D32` → 32 A), oil seals, motors (`2.2 kW` → 3 HP), and spoken or misspelt numbers. AI-assisted matches are marked **verify**, so the engineer confirms before fitting.

The built-in accuracy view includes 40 sample inputs and accepts a custom test set.

### Ranking by time to hand

For every holder within the chosen radius (5, 10 or 15 km), `src/app/engine.js` works out:

```
likelihood    = seller's YES rate × stock-list freshness   (× 0.85 when the match needs verifying)
fastest ETA   = min(self-pickup, courier)                   from the distance
time to hand  = fastest ETA + (1 − likelihood) × 45 min + 15 min when the listing needs verification
```

A dealer 2 km away whose list is a week old can rank below one 3 km away who confirmed stock today.

### Ping-to-Confirm

The engineer and dealer tabs communicate over the browser's `BroadcastChannel`. With a dealer tab connected, the prototype asks one seller at a time. Without a dealer tab, replies are simulated and labeled. A YES starts the 20-minute demo hold timer.

### The AI endpoint

`api/ai.js` is a Vercel function that calls Claude with the official Anthropic SDK. The prompts are fixed on the server, so the endpoint reads parts and can't be used as a general chatbot.

| Request | Body | Returns |
|---|---|---|
| `GET /api/ai` | none | `{ ai: true \| false, images: true }`: whether AI is set up |
| `POST /api/ai` | `{ kind: "one", text }` | one canonical part, confidence and a short reason |
| `POST /api/ai` | `{ kind: "photo", image: { media_type, data } }` | the markings it read, the canonical part, confidence |
| `POST /api/ai` | `{ kind: "batch", lines: [...] }` (up to 60) | one canonical part and confidence per stock-sheet line |

- Answers come back as structured JSON, checked against a schema.
- If the model declines a request, a server-side fallback retries it on another model.
- A shared Redis counter limits requests to 30 per visitor per minute and 100 per UTC day for the deployment by default.
- Input sizes are capped: text at 300 characters, sheet lines at 200, images at about 2.5 MB.
- The model defaults to `claude-opus-5-5` at low effort; set `LR_MODEL` to change it.

Without Claude credentials and the shared quota configuration, `GET` reports `ai: false` and the app runs on its rules alone. It says so in the places where AI would have helped, such as photo reading.

## Tech stack

- **[React 19](https://react.dev)** and **[Vite 8](https://vite.dev)**, with two pages in one build: the landing page and the app
- **[Motion](https://motion.dev)** for animation: text reveals, scroll-linked progress and parallax, layout transitions
- **[@anthropic-ai/sdk](https://github.com/anthropics/anthropic-sdk-typescript)** in one Vercel serverless function
- **[read-excel-file](https://www.npmjs.com/package/read-excel-file)** reads `.xlsx` and `.csv` stock sheets in the browser
- Browser APIs: `BroadcastChannel` (live phone), `localStorage` (saved data), Web Speech API (voice search, `en-IN`)
- Hosted on **[Vercel](https://vercel.com)**

## Project structure

```
index.html               landing page entry   → src/landing/main.jsx
app/index.html           app entry            → src/app/main.jsx
api/ai.js                Vercel function: server-side prompts → Claude

src/landing/Landing.jsx  landing page sections
src/app/App.jsx          app shell and view tabs
src/app/Breakdown.jsx    Breakdown search: input, photos, radar, results, ping, gate pass
src/app/Views.jsx        Dealer phone, Add stock, Cluster dashboard, Accuracy test
src/app/engine.js        all app state and logic, as plain JavaScript (read through useEngine())
src/app/data.js          sample sellers, orders, misses, stock sheet, test set and photos
src/lib/partdna.js       Part DNA decoder
src/lib/caps.js          AI, saved data, live link and voice, each with a fallback
src/shared/              logo and motion helpers (reveals, text reveal, scroll progress, parallax)
src/styles/              design tokens, landing styles, app theme
public/assets/img/       logo and social preview image
docs/screenshots/        images used in this README
```

## Run it locally

Needs Node.js 20 or newer.

```bash
npm install
```

```bash
npm run dev
```

This serves the landing page at http://localhost:5173 and the app at http://localhost:5173/app/. Everything works except the AI, because `api/ai.js` only runs on Vercel. To run the AI locally as well, use the Vercel CLI with the variables listed under Deploy:

```bash
npx vercel dev
```

To build for production (output in `dist/`):

```bash
npm test
npm run build
```

## Deploy

1. Import the repository into Vercel. `vercel.json` already sets the Vite build, the `dist` output, the function's 60-second limit and the `/app` route.
2. Set `ANTHROPIC_API_KEY`, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Optionally set `LR_AI_DAILY_LIMIT` for the shared daily request cap or `LR_MODEL` for the model.
3. Redeploy. Open `/api/ai` and check that it returns `"ai": true`.

## Accessibility

- Works with the keyboard alone, with visible focus, a skip link, and a menu that closes with Escape.
- Live updates (ping replies, the gate pass, import results) are announced to screen readers.
- Text reveals keep the plain heading text for screen readers.
- With **reduce motion** turned on in the system settings, every animation is replaced by a static view.
- Layouts are checked from 375 px phones to wide desktops, with no sideways scrolling.

## Limitations and next steps

- **Part families.** The rules decode ball bearings; belts, contactors, seals and motors rely on the AI. Next: rules for those families, built from real dealer sheets.
- **Real WhatsApp.** Replace the simulated phone with the WhatsApp Business API, so a dealer's YES arrives from their own phone.
- **Real data.** Onboard dealers and factories in one cluster, with live stock lists in place of the sample data.
- **Shared storage.** Saved orders and listings live in each visitor's browser; a real deployment needs a database.

---

<p align="center"><sub>Built for <b>Junction 2027 · Advantage Vidarbha</b>. All sellers, stock and orders in the prototype are sample data.</sub></p>
