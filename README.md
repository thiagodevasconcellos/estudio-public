# Estudio

Curated public source snapshot of a browser-based multitrack rehearsal and study workstation.

This repository is extracted from a larger private product and prepared specifically for public review. It keeps the engineering signal high while removing private authentication flows, internal infrastructure coupling, operational media catalogs, and third-party licensed material.

## What recruiters should see here

- A real React + Vite + TypeScript product surface, not a toy.
- Large interactive UI logic for multitrack playback, transport control, waveforms, A/B loops, markers, regions, mix snapshots, and saved playlists.
- Product work beyond CRUD: Web Audio, synchronized transport, waveform rendering, local persistence, and playback ergonomics.
- A standalone public demo mode powered by synthetic audio generated locally inside the repository.

## Product scope

Estudio is a practice workstation built for:

- synchronized stems playback
- queue and saved playlists
- A/B loop automation
- timeline markers and regions
- mix snapshots per session
- waveform navigation and zoom
- per-user playback preferences

The private live product runs inside an authenticated Rauhanara surface. This repository packages a safe public snapshot that can run independently.

## Tech stack

- React 19
- Vite 8
- TypeScript 6
- Web Audio API
- browser localStorage for client-side persistence in the public demo

## What is included

- Real frontend application code curated from the private product
- A standalone public demo mode with no dependency on private APIs
- A synthetic demo library generated locally from repository scripts
- Public-safe docs that explain the architecture and publication boundary

## What is intentionally not included

- private Rauhanara authentication and API handlers
- real user data or saved playlists from production
- internal deployment details
- third-party licensed audio libraries
- Moises operational manifests, source histories, or download URLs
- private imports, backups, and working catalogs

## Run locally

```bash
npm install
npm run demo:build
npm run dev
```

The public demo uses generated WAV stems and a synthetic catalog, so it is fully self-contained.

## Demo snapshot

![Estudio public demo](./docs/screenshots/public-demo.png)

Transport and mix snapshot workflow:

![Estudio transport and mix snapshots](./docs/screenshots/mix-snapshots-and-transport.png)

Mobile-oriented playback controls:

![Estudio mobile transport](./docs/screenshots/mobile-transport.png)

## Repository layout

```text
src/
scripts/
public/
  library/
docs/
  screenshots/
```

## Quick tour

- [docs/README.md](./docs/README.md)
- [docs/product-overview.md](./docs/product-overview.md)
- [docs/public-boundary.md](./docs/public-boundary.md)
- [docs/public-demo.md](./docs/public-demo.md)

## Why this repo is curated

The original workspace contains a private authenticated runtime, large local media catalogs, operational histories, and product data that should not be public. This snapshot keeps the implementation reviewable while replacing the risky parts with safe equivalents.
