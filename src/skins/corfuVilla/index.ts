import type { HomeSkin } from '../types';
import { CorfuVillaScene } from './CorfuVillaScene';

export const corfuVillaSkin: HomeSkin = {
  id: 'corfu-villa',
  name: 'Ionian Cliff Villa',
  locationLabel: 'Corfu, Greece',
  geo: {
    lat: 39.6243,
    lon: 19.9217,
    timezone: 'Europe/Athens',
  },
  slots: {
    bed: { position: [-2.25, 0.48, 2.05], rotationY: Math.PI / 2 },
    stove: { position: [-2.12, 0, -2.55], rotationY: -Math.PI / 2 },
    counter: { position: [-2.12, 0, -1.25], rotationY: -Math.PI / 2 },
    table: { position: [0.2, 0, 2.05], rotationY: Math.PI },
    couch: { position: [2.35, 0, -1.05], rotationY: Math.PI },
    armchair: { position: [2.25, 0, 1.65], rotationY: -Math.PI * 0.35 },
    window: { position: [0.2, 0, -2.65], rotationY: Math.PI },
  },
  flavor: {
    SLEEP: [
      'Dreaming to the distant wash of Ionian waves',
      'Sleeping beneath cool Aegean cotton',
      'Resting quietly with sea breeze through the arch',
    ],
    BREW_DRINK: [
      'Simmering Greek briki coffee with cardamom',
      'Steeping mountain sage tea in stoneware',
      'Pouring chilled lemon verbena water',
    ],
    COOK: [
      'Simmering roasted garlic & tomato broth',
      'Tossing lemon herb greens with olive oil',
      'Warming crusty village bread in copper',
    ],
    EAT: [
      'Enjoying olives, warm bread, and feta at the table',
      'Savoring a slow Mediterranean meal',
      'Taking an unhurried lunch by the sea arch',
    ],
    READ: [
      'Lost in a chapter while bougainvillea sways outside',
      'Curled in linen with a paperback',
      'Turning pages in the sunlit reading corner',
    ],
    WATCH_TV: [
      'Unwinding on the linen couch for an episode',
      'Laughing softly at late-night animation',
      'Cozying up on the cushions for TV time',
    ],
    STRETCH: [
      'Stretching toward the bright Mediterranean arch',
      'Taking slow breaths in the cliffside breeze',
      'Loosening shoulders by the open terrace',
    ],
    WINDOW_GAZE: [
      'Watching sailboats cross the sapphire horizon',
      'Listening to cicadas and waves below the cliff',
      'Admiring bougainvillea in the coastal light',
    ],
  },
  palette: {
    primary: '#d47250',
    secondary: '#4b86b4',
    accent: '#d82678',
    wall: '#f4ede2',
    floor: '#c77452',
    lampColor: '#ffaa4c',
    skyTint: '#4a88cf',
  },
  SceneComponent: CorfuVillaScene,
};
