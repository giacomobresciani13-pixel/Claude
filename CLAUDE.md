# China Ready — project guide for Claude

## What this app is
China Ready is a practical travel guide for foreigners planning their first trip to mainland China. It answers two questions:

1. How do I set up my trip? (visa, payments, internet, apps, transport, money, safety)
2. Where should I go and how do I get around once there? (cities, specific places, how to reach them, what to know on site)

Target user: an English-speaking traveller (Australia, Europe, US) with no knowledge of Chinese, using a phone. The app must feel like advice from a friend who has been there, not a generic encyclopedia.

The app lives in `china-guide/`. It is published to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.

## Decisions taken (keep updated)
- Plain HTML/CSS/JS, no build step. Content in `china-guide/data/` (JSON). `data/manifest.json` lists every content file: the app and the service worker both read it, so a new file must be added there.
- City files have `status`: `coming-soon`, `draft` (old content, not yet checked) or `complete`. Practical facts carry `lastChecked` ("Month YYYY") or `null` → the app shows "Not yet checked — check before you go". Empty template fields show "Check before you go".
- The map is an optional extra: MapLibre is self-hosted in `vendor/`, loaded only when the user opens the map. The place list never depends on the map.
- Base map (decided by Giacomo, Dec 2026): mainland China uses Amap (Gaode) raster tiles with English labels (`webrd0X.is.autonavi.com`, `lang=en`), used without an official API key. Amap tiles are GCJ-02, so places and the GPS dot are converted with `Geo.wgsToGcj`. If no tile loads in 10 s, the map falls back to OpenFreeMap (WGS-84). Hong Kong always uses OpenFreeMap. The "where am I" button is custom (not MapLibre's GeolocateControl) because of the conversion.
- Coordinates are WGS-84; converted to GCJ-02 for Amap links (`js/geo.js`).
- Service worker: cache-first with background update. Bump `CACHE` in `sw.js` when app files change.
- Combined destinations (Shenzhen & Guangzhou, Guilin & Yangshuo) are one city file; each place has an `area` field.

## Language rules
- All app content is in English. Clear, short sentences. No jargon.
- Always give place names in three forms: English name, Chinese characters, pinyin. Example: Temple of Heaven — 天坛 — Tiāntán. (Travellers show the characters to taxi drivers and type them into Chinese map apps.)
- Talk to the owner (Giacomo) in Italian. He is not a developer: explain every change in simple Italian, say what you did, why, and how he can check it. Never assume technical knowledge.

## Technical choices
- Build a web app / PWA: works in Safari on iPhone and iPad, can be added to the Home Screen, works offline once loaded.
- Keep it simple: plain HTML/CSS/JavaScript or a lightweight framework. No backend, no login, no database unless Giacomo asks.
- Content lives in data files (e.g. `data/cities/*.json`, `data/setup/*.json`), not hard-coded in the pages, so it is easy to add places.
- Mobile-first design. Large tap targets. Must be readable on a small phone screen.
- Offline is essential: travellers in China often have poor access to Western services. Cache all content with a service worker.
- Do not depend on Google services (Google Maps, Google Fonts, Google Analytics, reCAPTCHA): they are blocked in mainland China. Use system fonts and self-hosted assets.
- Deploy to GitHub Pages (or Vercel). Tell Giacomo the link after each deploy.

## App structure

### Part 1 — "Set up your trip" (step-by-step checklist)
A checklist the user ticks off, ordered by when to do it (e.g. "8 weeks before", "2 weeks before", "on arrival"). Progress is saved on the device (localStorage, wrapped in try/catch).

Sections:
1. Entry & visa — visa-free entry (which nationalities, how many days), 240-hour visa-free transit (eligible ports, onward-ticket rule), when you need a full visa, passport validity, arrival card.
2. Payments — Alipay and WeChat Pay: how to link a foreign card, verification steps, daily limits, backup cash (CNY), which cards work.
3. Internet — why many Western apps don't work (Google, WhatsApp, Instagram), options: eSIM/roaming (often bypasses the restrictions), local SIM, VPN (legal grey area — state facts neutrally, no instructions on circumventing laws beyond what travellers commonly do with roaming).
4. Essential apps — install BEFORE leaving: Alipay, WeChat, a map app (Amap/Gaode or Apple Maps), Didi (taxis), Trip.com (trains, hotels), a translator. For each: what it's for, setup tips, English support.
5. Transport — high-speed trains (booking with passport, stations, ID check, arrive early), metro, Didi, domestic flights.
6. Accommodation — hotels must be licensed to host foreigners; how to check before booking; passport registration.
7. Money & budget — typical daily costs by travel style, tipping (not expected), bargaining (only in markets).
8. Safety, health & etiquette — emergency numbers, pharmacies, tap water, common scams near tourist sites, etiquette basics.
9. Useful phrases — with characters, pinyin, and a "show this to the driver/waiter" full-screen mode.

### Part 2 — "Places" (the core of the app — make it specific)
For each city: why go, how many days, best season, how to get there from other main cities (train time and typical price range), which area to stay in, getting around.

Start with these cities, in this order:
1. Beijing 2. Shanghai 3. Xi'an 4. Chengdu 5. Guilin & Yangshuo 6. Hangzhou 7. Shenzhen & Guangzhou 8. Zhangjiajie 9. Chongqing 10. Hong Kong (note: separate entry rules, different currency, different internet)

For each place (attraction, neighbourhood, food street, viewpoint), use this exact template:
- Name — 中文 — pinyin
- One-line "why go"
- How to get there: nearest metro station + exit, or taxi instructions; address in Chinese characters to show the driver
- Tickets: price range, whether advance booking is required (many sites need booking days ahead with a passport, often via WeChat mini-programs), how foreigners can book
- Opening hours & closed days (e.g. many museums close on Mondays)
- Time needed
- Best time to visit (time of day, avoid Chinese public holidays: Spring Festival, May 1st week, National Day Golden Week 1–7 Oct)
- Insider tips (entrance to use, what to skip, crowd hacks)
- Nearby (what to combine it with)

Also include sample itineraries: 7 days (Beijing + Xi'an or Shanghai), 10 days, 14 days classic route, with trains between cities.

## Accuracy rules (very important)
- Rules for visas, payments and ticket booking change often. Before writing or updating these, check official or recent sources (Chinese embassy/consulate sites, National Immigration Administration, official attraction booking pages, recent reputable travel sources).
- Every practical fact (visa rules, prices, opening hours) gets a "Last checked: Month YYYY" label in the app.
- Never invent prices, opening hours, metro exits or addresses. If you can't verify something, say so to Giacomo and mark it in the content as "check before you go".
- Prices: give ranges in CNY, with an approximate conversion only as a hint.
- Keep political topics out of the content: practical, neutral travel information only.

## How to work
- Work in small steps. After each step, explain in Italian what changed and how to see it.
- Before big changes (new structure, new framework, deleting content), propose a plan in Italian and wait for approval.
- Add content city by city; finish one city completely before starting the next.
- Commit with clear messages. Keep this CLAUDE.md updated when decisions change.
