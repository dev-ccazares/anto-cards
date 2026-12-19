# Anto Cards

A React + Vite + TypeScript PWA memory/matching-pairs game made for kids. Find
pairs of animal cards alone or with friends in turn-based rooms using a
6-character code, QR or share link over PeerJS/WebRTC.

- **No backend, no paid services.** The whole app (including peer signaling via
  PeerJS's public broker) is static and installable.
- **Solo mode**: find every pair at your own pace; a correct match keeps the
  turn and a miss simply flips the cards back.
- **Multiplayer rooms**: the host device is the authority. Guests watch live and
  may only send `FLIP` intents on their turn. A match keeps the turn, a miss
  passes it to the next connected player in join order. Disconnected players
  keep their seat and pairs and are skipped; the most pairs wins (ties allowed).
- **Three levels**: Fácil (6 pairs), Normal (8 pairs) and Reto (10 pairs).
- **Kid-friendly Spanish UI** with large touch targets, voice prompts, chimes
  and two pastel themes (niña / niño).
- **PWA with automatic updates**: a new build is applied in the lobby or after a
  game ends; reloads wait while a game is being played. There is also a manual
  "Buscar actualización" check on the home screen.

## Requirements

- Node.js 20+ and npm.
- A modern browser with WebRTC (Chrome, Edge, Safari, Firefox).
- HTTPS for camera (QR scanner), installation and reliable PWA behaviour.

## Development

```bash
npm install
npm run dev
```

Open the printed URL. Use a private window or a second device to test a room:
create a room on one device, then join with the code, QR or link on the other.

## Checks

```bash
npm test        # Vitest unit tests (engine, protocol, identity, cards, audio, connection helpers)
npm run lint    # Oxlint
npm run build   # tsc -b + production build into dist/
```

## Project layout

- `src/game/engine.ts` — authoritative `GameAuthority`: deck, turns, mismatch
  timer, skipping disconnected players, finish/winner logic. Public snapshots
  hide the artwork of face-down cards.
- `src/services/connection/hostService.ts` / `clientService.ts` — PeerJS room
  host and guest transport with heartbeat, reconnect and validation.
- `src/services/storage/identity.ts` — player identity, room bindings, host
  room/game persistence and solo stats in `localStorage`.
- `src/stores/` — Zustand stores for app/screen/theme, game snapshot, toasts and
  PWA update state.
- `src/hooks/` — connection, solo game, feedback/audio, bootstrap restore and
  wake lock bindings.
- `src/features/` — home, solo, host, join and guest screens plus shared game
  components (QR sharing, difficulty picker, players list, finish card).
- `src/components/` — reusable UI: cards and local SVG animal art, board, score
  board, modals, buttons, toasts and install/theme controls.
- `public/` — PWA icons, favicon and Apache `.htaccess` cache rules.

## GitHub Pages

The project is published at **https://dev-ccazares.github.io/anto-cards/**.
GitHub Pages serves the `gh-pages` branch (Settings → Pages → Deploy from a
branch → `gh-pages` / root), which contains the production build made with
`--base /anto-cards/` so the PWA works under the `/anto-cards/` path.

Run tests and lint first, then publish a new build:

```bash
npm test && npm run lint
npm run deploy:pages
```

`deploy:pages` builds into `dist/` and force-pushes that folder as the
`gh-pages` branch. To reproduce the Pages build locally:

```bash
npm run build -- --base /anto-cards/
npm run preview -- --port 4173 --base /anto-cards/
# open http://localhost:4173/anto-cards/
```

## Production

```bash
npm ci
npm run build
```

Upload the **contents of `dist/`** to any static host (for Apache/Hostinger,
overwrite `public_html`). The build includes `version.json`, which the app
fetches with `cache: 'no-store'` to detect published updates, plus the Workbox
service worker and web manifest. Use `npm run build -- --base /subpath/` for a
site served from a subpath; the root build uses `/`.
