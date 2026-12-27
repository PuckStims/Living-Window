# Windowpane (Living Window)

A cozy, real-time 3D multi-room cutaway diorama web app built with **Vite**, **React**, **TypeScript**, **Three.js** (`@react-three/fiber` & `@react-three/drei`), **Zustand**, and **SunCalc**.

## Features

- **Real-Time Location-Anchored Lighting (`suncalc`)**: Computes live sun azimuth, altitude, directional shadows (`PCFSoftShadowMap`), sky gradients, dynamic horizon fog, and golden-hour color temperature for each skin's coordinates and IANA timezone. Automatically toggles indoor sconces, candles, and lanterns when sun altitude drops below 6°.
- **Live Open-Meteo Weather**: Fetches current temperature (°F), cloud cover, and weather conditions (no API key required, cached every 30 minutes with graceful fallback) and drives instanced exterior rain/snow particles.
- **Multi-Agent Autonomous Life (`Elliot` & `Sophia`)**:
  - **Elliot**: Articulated resident with bent-knee seated poses, reclined sleep breathing, held paperback book, simmering pan, and carried steaming mug, driven by a deterministic utility-and-rules brain (`periodic`, `criteria`, `rules`, `hysteresis`, `Mulberry32` PRNG) with `SimSnapshot` v3 persistence and 24-hour offline catch-up.
  - **Sophia**: Autonomous black cat companion running on the same decision primitives—supervising kitchen prep, basking in outdoor sunbeams in fair weather, retreating indoors in rain/cold/night, curling into naps, and following Elliot room-to-room.
- **Distinct 3-Zone Multi-Room Homes & Grounded Exteriors**:
  - **Ionian Cliff Villa** (*Corfu, Greece*): `Bedroom Alcove`, `Living & Kitchen`, and outdoor `Sea Terrace` with a bougainvillea pergola, seated on a sculpted limestone headland with Italian cypresses, olive trees, shoreline boulders, drifting sailboats, and animated Ionian Sea.
  - **Crossroads Timber Cabin** (*Olympic Peninsula, WA*): `Kitchen & Alcove`, `Hearth Hall` (woodstove fire, hanging dried herbs, brass keys, black pillar candles, triple-moon emblem, apothecary jars), and outdoor `Woodland Porch`, grounded in a mossy clearing with evergreen pines, a carved crossroads lantern path, a woodland stream, and distant Olympic ridges.
- **Procedural Web Audio & Second-Monitor Eco Mode**: Muted-by-default Web Audio ambient beds (surf & crickets for Corfu; pine wind & hearth embers for the Cabin; rain patter and kitchen warmth), plus ~30 FPS Eco Mode, 3-way **Follow** camera (`Off` → `Elliot` → `Sophia`), **Mind** provenance drawer, and **Time Peek** lighting preview.

## Architecture

```text
src/
├── audio/           # Procedural zero-asset Web Audio ambient soundscapes
├── components/      # Resident (Elliot), PetCat (Sophia), DioramaScene, SkyAndLighting, WeatherParticles, Hud
│   ├── environment/ # AnimatedWater, ProceduralTerrain, InstancedFoliage
│   └── fx/          # FlickeringFlame, RisingSteam, TvScreenGlow
├── data/            # TV shows, page-counted books, deterministic mediaManager
├── engine/          # Simulation core, primitives, behavior brains, world layout & noise, persistence, tests
└── skins/           # Swappable HomeSkin contract + corfuVilla & hekateCabin 3-zone homes
```

## Running Locally

```bash
npm install
npm run dev
```

Tests, lint & build:

```bash
npm test
npm run lint
npm run build
```
