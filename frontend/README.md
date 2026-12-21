# الهروب من السايس — Frontend

React + Vite SPA for the pixel-art chat game. This repo is the frontend only —
win/loss decisions always come from the FastAPI backend.

## Running it

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and adjust:

```bash
cp .env.example .env
```

- `VITE_API_URL` — base URL of the FastAPI backend (no trailing slash), e.g.
  `http://localhost:8000`. Used for every request except in mock mode.
- `VITE_USE_MOCK` — `true` to run entirely against the built-in fake backend
  (`src/api/mock.js`, 1–2s simulated delays, no server needed), `false` to talk
  to `VITE_API_URL` for real. Typing `مستشفى` into the mock wins the level.

```bash
npm run build    # production build into dist/
npm run preview  # serve the production build locally
npm run lint      # oxlint
```

## Assets still needed

These were not provided yet. The app degrades gracefully without them (see
below) but will look better once they're dropped in:

- `public/fonts/PixelAE-Regular.woff2` and `PixelAE-Bold.woff2` (and/or `.ttf`
  fallbacks) — until these exist, text falls back to a monospace stack
  (`src/styles/fonts.css`).
- `public/assets/start-bg.webp` — until it exists, the start screen falls back
  to a plain pixel-palette gradient background.
- `public/assets/sayes1-leave.webp` and the three `sayesN-lose.webp` images —
  until they exist, the game falls back to that level's `-talk` image (per the
  brief) instead of showing a broken image.

## Layout tuning

All position/size values for the in-game dialogue box and input row live in
`src/game/layout.js`, expressed as percentages of the scene frame, with an
optional per-level override. Open the game with `?layout=debug` in the URL to
see a labeled 10% grid and outlines of both boxes for quick tuning.

## Structure

```
src/api       client.js (real backend), mock.js (fake backend), index.js (switch), types.js
src/audio     vendored ZzFX/ZzFXM engine, sfx.js, music.js, voice.js, audioManager.js
src/components  PixelButton, PixelPanel, PixelInput, DialogueBox, StatsBar, MuteButton, SceneImage, LayoutDebugGrid
src/game      characters.js, layout.js, useGame.js (state machine), useTypewriter.js, imageStore.js
src/screens   StartScreen, GameScreen, ResultOverlay
src/styles    fonts.css, pixel.css
```
