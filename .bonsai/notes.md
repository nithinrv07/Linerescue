# LineRescue audit notes

- Audited commit 6f08462 for Junction 2027 PS2. Assumed a two-tab judging demo and a small Hingna pilot with concurrent requests.
- AID publicly describes the challenge as finding a nearby spare to restart a factory line. Full participant brief and judging rubric were unavailable publicly. UPSPARE is the closest competitor found.
- Priorities: preserve safety-critical part attributes, make confirmations and holds real across devices for a pilot, persist inventory changes, cancel stale retries and AI replies, and distinguish estimates from field observations.
- Verified npm ci and production build, the Edge two-tab YES-to-gate-pass-to-saved-order flow, and targeted cases for incompatible parts, reverted stock, stale retries, stale AI errors, CSV parsing and the 35/40 sample decoder result.
- No tracked files changed. Live Claude, Vercel and supplier operations were not verified.


## Prototype implementation

- Kept the teammate confirmation in two tabs. Added a repeatable SKF 6205-2RSH demo, a C3 review-only candidate, a marked simulation fallback, pickup pass expiry, and dealer completion status. No hardware or live vendor accounts required.
- Stock now uses saved listing revisions and pickup records. Imports update the same seller and description, preserve zero counts, and require a quantity column. Estimates, sample history, and timed demo outcomes are labeled.
- Cancelled stale ping retries and photo/text AI responses. Optional Claude now requires the shared quota configuration and falls back to rules when the quota service is unavailable.
- Verification: npm test, production build, git diff --check, and Edge teammate YES through pickup and post-reload quantity (6 to 5). Live Claude and Redis and physical dealer operations were not exercised.


## UI refinement

- Preserved the graphite and orange theme. Simplified the landing hero and organized breakdown search and nearby stock side by side on wide screens. Photo, voice and the schematic map use native disclosures. Seller rows show the listed part, quantity, match status and pickup estimate.
- Verified landing, breakdown and dealer layouts in Edge at 320, 390, 768, 1024 and 1440 pixels. Checked rendered desktop and mobile captures, keyboard skip, map disclosure and the complete two-tab pickup.
- Production build, npm test, git diff --check and the Impeccable detector passed. No new assets or dependencies were needed.
