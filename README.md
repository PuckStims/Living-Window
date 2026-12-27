# Windowpane (Living Window)

A cozy, real-time 3D cutaway diorama web app built with **Vite**, **React**, **TypeScript**, **Three.js** (`@react-three/fiber` & `@react-three/drei`), **Zustand**, and **SunCalc**.

## Features

- **Real-Time Location-Anchored Lighting (`suncalc`)**: Computes live sun azimuth, altitude, directional shadows (`PCFSoftShadowMap`), sky gradients, and golden-hour color temperature for each skin's latitude, longitude, and IANA timezone. Automatically switches indoor lamps and candles on when sun altitude drops below 6°.
- **Live Open-Meteo Weather**: Fetches current temperature (°F), cloud cover, and weather conditions (no API key required, cached every 30 minutes with graceful fallback) and toggles subtle exterior rain or snow particles.
- **Autonomous Cozy Daily Routine**: A low-poly resident lives an everyday routine anchored to the active home's local clock (`SLEEP`, `STRETCH`, `BREW_DRINK`, `COOK`, `EAT`, `READ`, `WINDOW_GAZE`, `WATCH_TV`).
- **Media Catalog & Persistence**:
  - **TV Shows**: Animated comedies with real-time episode countdowns and automatic show rotation on the couch.
  - **Books**: Fantasy & paranormal reading list with `localStorage`-persisted bookmarks and real-time reading progress.
- **Swappable Room Skins**:
  - **Ionian Cliff Villa** (*Corfu, Greece*): Whitewashed stucco, terracotta tile floor, arched terrace overlooking the Ionian Sea, bougainvillea, olive trees, and warm evening sconces.
  - **Crossroads Timber Cabin** (*Olympic Peninsula, WA*): Grounded stone-and-timber cabin surrounded by evergreen pines, flickering woodstove hearth, hanging dried herbs, brass keys, black pillar candles, triple-moon emblem, and apothecary jars.
- **Minimal Translucent HUD**: Switch skins, view live local time & weather, scrub 24 hours with **Time Peek** (**Return to Live**), or **Nudge Activity** on demand.

## Architecture

```text
src/
├── engine/        # Simulation core (simStore, scheduler, suncalc & Open-Meteo environment)
├── data/          # TV shows, books, and mediaManager (rotation + localStorage bookmark)
├── skins/         # Swappable HomeSkin contract + corfuVilla & hekateCabin skins
└── components/    # Resident, SkyAndLighting, WeatherParticles, DioramaScene, Hud
```

## Running Locally

```bash
npm install
npm run dev
```

Build & lint:

```bash
npm run build
npm run lint
```
