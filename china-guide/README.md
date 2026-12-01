# China Ready 中

Guida web in inglese (installabile sul telefono come app) per chi va in Cina per la prima volta.
Funziona offline dopo la prima apertura.

## Le 4 schede
- **Setup** — checklist "Set up your trip", ordinabile per tempo ("8+ weeks before"…) o per argomento (9 sezioni). Le spunte restano salvate sul telefono.
- **Places** — le 10 città nell'ordine scelto. Ogni città ha una panoramica e una lista di luoghi con la scheda fissa (come arrivare, biglietti, orari, tempo necessario, momento migliore, consigli, nei dintorni). Mappa opzionale.
- **Phrases** — frasi con caratteri, pinyin, audio e modalità "mostra a schermo intero".
- **SOS** — numeri di emergenza e frasi rapide.

## Dove sono i contenuti
Tutti i testi sono in `data/` (file JSON):
- `data/manifest.json` — l'elenco di tutti i file. **Se aggiungi un file, aggiungilo qui** (lo usano sia l'app sia la cache offline).
- `data/setup/*.json` — le 9 sezioni del setup.
- `data/cities/*.json` — una città per file. `status`: `coming-soon`, `draft` (bozza) o `complete`.
- `data/phrases.json`, `data/emergency.json`, `data/meta.json` (fasi temporali, categorie, festività).

Ogni dato pratico ha `lastChecked` (es. `"December 2026"`). Se è `null`, l'app mostra "Not yet checked — check before you go".
I campi vuoti dei luoghi mostrano "Check before you go".

## Provarla sul computer
```bash
cd china-guide && python3 -m http.server 8000
```
Poi apri http://localhost:8000

## Note tecniche
- La libreria della mappa (MapLibre) è salvata in `vendor/`. In Cina continentale la mappa usa Amap (Gaode) con i nomi in inglese; a Hong Kong, o se Amap non carica, usa OpenFreeMap. La mappa richiede internet: se non carica, la lista dei luoghi funziona lo stesso.
- Le coordinate sono WGS-84; per Amap vengono convertite in GCJ-02 (`js/geo.js`).
- Dopo una modifica ai file dell'app, aumenta il numero di versione `CACHE` in `sw.js`.
