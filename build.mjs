// Builds public/ for Vercel:
//   site/            -> public/          (landing page and shared assets)
//   src/app.html     -> public/app/      (the working prototype, re-themed, claude.ai capabilities swapped for src/shim.js and /api/ai)
import fs from "node:fs";

fs.rmSync("public", { recursive: true, force: true });
fs.cpSync("site", "public", { recursive: true });

let html = fs.readFileSync("src/app.html", "utf8");
function swap(a, b, count = 1) {
  const n = html.split(a).length - 1;
  if (n !== count) { console.error(`build: expected ${count} of ${JSON.stringify(a.slice(0, 70))}, found ${n}`); process.exit(1); }
  html = html.split(a).join(b);
}

// All of the app's CSS goes into <head>, then the shared tokens and the theme on top.
const styles = [];
html = html.replace(/<style>([\s\S]*?)<\/style>\n?/g, (_, css) => { styles.push(css); return ""; });
swap(/<link rel="preconnect" href="https:\/\/fonts.googleapis.com">\n<link href="[^"]*Literata[^"]*" rel="stylesheet">/.exec(html)?.[0] ?? "<missing font links>",
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">\n' +
  "<style>" + styles.join("\n") + "</style>\n" +
  '<link rel="stylesheet" href="/assets/css/tokens.css">\n<link rel="stylesheet" href="/assets/css/app-theme.css">');

swap("<title>LineRescue prototype</title>", "<title>LineRescue · Find a spare part now</title>");
swap('<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
  '<meta name="description" content="LineRescue app: decode a part, see nearby holders ranked by time-to-hand and ping the top three for a YES.">\n' +
  '<meta name="theme-color" content="#0b0d10">\n<link rel="icon" href="/assets/img/logo.svg" type="image/svg+xml">\n' +
  '<script src="/app/shim.js"></script>');

// New app bar: brand links home, status chips, segmented view tabs.
swap(`<header class="band">
 <div class="wrap">
  <div>
   <h1>LineRescue</h1>`, `<header class="band appbar">
 <div class="wrap">
  <div>
   <div class="brandrow"><a class="brand" href="/" aria-label="LineRescue home"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--accent)"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="var(--accent-fg)" stroke-width="2.4"/><circle cx="16" cy="16" r="3" fill="var(--accent-fg)"/><path d="M3 16h5.5l2-4 3 8 2-4H29" fill="none" stroke="var(--accent-fg)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/></svg><h1>LineRescue</h1></a><span class="proto">Live prototype</span></div>`);

// Radar gets a rotating sweep behind it.
swap('<svg class="radar" id="radar" viewBox="0 0 420 420" role="img" aria-label="Distance map of nearby part holders"></svg>',
  '<div class="radar-wrap"><span class="radar-sweep" aria-hidden="true"></span><svg class="radar" id="radar" viewBox="0 0 420 420" role="img" aria-label="Distance map of nearby part holders"></svg></div>');

// AI calls go to /api/ai, which holds the prompts.
swap("const v=await AI.json(p);", "const v=await AI.ask({kind:'one',text:String(text).slice(0,300)});");
swap("const v=await AI.json(p,{images:[blob]});", "const v=await AI.ask({kind:'photo',image:await window.__lrB64(blob)});");
swap("const v=await AI.json(p),out=[];", "const v=await AI.ask({kind:'batch',lines:lines.map(t=>String(t).slice(0,200))}),out=[];");
swap("AI is not available in this view. Type the code", "AI is not set up on this site. Type the code");

// The live phone links two windows of one browser here.
swap("<li>Open this page on the second device, signed in to Claude, and pick <b>Dealer phone</b>.</li>",
  "<li>Open this page in a second window of the same browser and pick <b>Dealer phone</b>. Put the two windows side by side.</li>");
swap("Open this view on a second phone or laptop during the demo.", "Open this view in a second browser window during the demo.");
swap("Open this page on a second device and pick Dealer phone, so a teammate can tap YES for real.",
  "Open this page in a second window of this browser and pick Dealer phone, so a teammate can tap YES for real.");
swap("open the page on claude.ai, signed in, on both devices.", "open the page in a browser that supports it, such as Chrome.");
swap("'Saved data: shared'", "'Saved data: this browser'", 2);
html = html.replace(/<meta name="claude:search"[^>]*>\n?/, "");

fs.mkdirSync("public/app", { recursive: true });
fs.writeFileSync("public/app/index.html", html);
fs.copyFileSync("src/shim.js", "public/app/shim.js");
console.log("built public/ (landing) and public/app/ (" + html.length + " bytes)");
