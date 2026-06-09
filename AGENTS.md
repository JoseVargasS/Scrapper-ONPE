# AGENTS.md

## Project Overview

This repo is a responsive ONPE election results monitor.

It has one Node/Express backend and one React/Vite frontend:

- `server/index.js`: Express server, ONPE API client, response normalization, CORS.
- `src/main.jsx`: React app and dashboard components.
- `src/styles.css`: visual system and responsive layout.
- `public/data/peruLow.json`: ONPE GeoJSON used to render the real Peru map.
- `scripts/dev.mjs`: starts API on `3001` and Vite in one command.
- `render.yaml`: Render deployment config.

## Commands

Install:

```powershell
npm install
```

Run full development stack:

```powershell
npm run dev
```

Build:

```powershell
npm run build
```

Run production server locally:

```powershell
npm start
```

Syntax checks:

```powershell
node --check server/index.js
node --check scripts/dev.mjs
```

## Development URLs

`npm run dev` starts:

- API: `http://127.0.0.1:3001`
- Vite: `http://127.0.0.1:5173` or the next available port.

The frontend uses:

- dev: `${VITE_API_URL || "http://127.0.0.1:3001"}/api/results`
- prod: `/api/results`

## Tunnels And CORS

The backend intentionally allows development origins for:

- `localhost`
- `127.0.0.1`
- `*.devtunnels.ms`
- `*.ngrok-free.app`
- `*.ngrok.app`
- `*.trycloudflare.com`

Extra origins can be passed with:

```powershell
$env:CORS_ORIGINS="https://my-temp-domain.example"
npm run dev
```

If the API itself is tunneled, use:

```powershell
$env:VITE_API_URL="https://my-api-tunnel.example"
npm run dev
```

## ONPE Data Notes

Do not scrape screenshots or DOM text if the API endpoints still work. The app queries ONPE public read-only endpoints under:

```text
https://resultadosegundavuelta.onpe.gob.pe/presentacion-backend/
```

ONPE requires browser-like headers. Keep `browserHeaders` in `server/index.js` unless you validate a replacement against real ONPE responses.

The backend normalizes:

- general act totals
- candidates
- foreign vote
- special votes
- per-region winners

## Map Notes

Use `public/data/peruLow.json` for the real Peru map. Do not replace it with square tiles or CSS-art maps.

The GeoJSON feature ids match ONPE ubigeos, for example:

- `010000`: Amazonas
- `140000`: Lima
- `250000`: Ucayali

`src/main.jsx` projects the GeoJSON into SVG paths client-side.

## UI Priorities

Keep the dashboard operational, not marketing-like:

- Candidate cards should appear before the map and foreign vote section.
- The act percentage must not dominate the whole screen.
- Refresh should use skeleton/shimmer states, not spinners.
- Keep the real Peru map as the main geographic visual.
- Preserve dark/light theme behavior.
- Avoid generic AI-looking gradients or decorative blobs.

## Verification Checklist

Before handing off UI or data changes:

```powershell
npm run build
```

Then, if possible, run:

```powershell
npm run dev
```

Check:

- `GET http://127.0.0.1:3001/api/results` returns JSON.
- Vite loads the app.
- The map renders 25 region paths, not tiles.
- The refresh button still updates data without F5.

## Deployment Notes

Render uses `render.yaml`:

- build: `npm ci && npm run build`
- start: `npm start`

In production, Express serves `dist/` and `/api/results` from the same origin, so CORS should not be involved.
