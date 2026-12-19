# LineRescue

Spare parts in minutes for stalled factory lines. LineRescue is a hyperlocal spare-parts finder for SME plants in Nagpur (Hingna MIDC, Butibori MIDC, MIHAN). It is a prototype for Junction 2027 · Advantage Vidarbha.

- **`/`** is the landing page: the story, how it works, the features, and what's real versus simulated.
- **`/app/`** is the working prototype: Breakdown search, Dealer phone, Add stock, Cluster dashboard and the accuracy test.

## What runs where

| Feature | How |
|---|---|
| Part DNA decoder, substitute graph, time-to-hand ranking, radar, Fix-or-Fetch | In the browser, always on |
| AI reading of messy text, stock sheets and part photos | `api/ai.js` → Claude. On only when `ANTHROPIC_API_KEY` is set; otherwise the app shows "AI reading: off" and uses the rules alone |
| Dealer phone (Ping-to-Confirm) | Live between two windows of the same browser (BroadcastChannel). Other replies are simulated |
| Saved orders, misses and listings | The visitor's own browser (localStorage) |
| Voice search | The browser's speech recognition (Chrome, Edge, Safari) |

Dealers, factories and their stock are sample data made up for the prototype.

## Layout

```
site/            landing page and shared assets (tokens.css, site.css, app-theme.css, site.js, images)
src/app.html     the prototype app (single file, vanilla JS)
src/shim.js      browser stand-ins for AI, saved data, live link and voice
api/ai.js        Vercel function: builds the prompts server-side and calls Claude
build.mjs        writes public/ (landing + re-themed app); Vercel runs it on each deploy
```

## Run locally

```bash
npm install
```

```bash
node build.mjs
```

```bash
npx vercel dev
```

## Turn on AI

In Vercel: Project → Settings → Environment Variables → add `ANTHROPIC_API_KEY`, then redeploy. The model defaults to `claude-opus-5-5` at low effort (`LR_MODEL` overrides it). `/api/ai` keeps its prompts on the server and allows 30 requests a minute per visitor, so the link can't be used as a general chat proxy.

## Demo in two windows

1. Open `/app/` twice and put the windows side by side. In one, click **Dealer phone**.
2. In the other, search `6205-2RS` and tap **Urgent: ping the top 3**.
3. The dealer window rings. Tap **YES** and the first window shows gate pass LR-4121. Tap **Part in hand** to log the order to the Cluster dashboard.
