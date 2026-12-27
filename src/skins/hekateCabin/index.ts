import type { HomeSkin } from '../types';
import { HekateCabinScene } from './HekateCabinScene';

export const hekateCabinSkin: HomeSkin = {
  id: 'hekate-cabin',
  name: 'Crossroads Timber Cabin',
  locationLabel: 'Olympic Peninsula, WA',
  geo: {
    lat: 47.8021,
    lon: -123.6044,
    timezone: 'America/Los_Angeles',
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
      'Sleeping soundly while rain-scented pines rustle',
      'Curled beneath a mossy patchwork quilt',
      'Resting quietly beside the warm hearth embers',
    ],
    BREW_DRINK: [
      'Steeping mugwort and wild blackberry leaf tea',
      'Warming spiced cider in a copper kettle',
      'Pouring roasted hazelnut coffee into stoneware',
    ],
    COOK: [
      'Simmering forest mushroom & thyme stew',
      'Baking rosemary skillet bread on the range',
      'Tending a fragrant pot of root vegetable soup',
    ],
    EAT: [
      'Enjoying hot stew and crusty bread at the table',
      'Sharing a quiet cabin meal by timber light',
      'Warming hands around a wooden bowl',
    ],
    READ: [
      'Reading tucked beside the crackling woodstove',
      'Lost in a fantasy chapter under amber lamplight',
      'Savoring a long reading session in the armchair',
    ],
    WATCH_TV: [
      'Settled into the sage couch for an episode',
      'Catching animated comedies on a quiet evening',
      'Relaxing on the plush cushions with TV glow',
    ],
    STRETCH: [
      'Stretching gently beneath the cedar rafters',
      'Taking deep woodland breaths by the wide window',
      'Rolling shoulders near the warm stove',
    ],
    WINDOW_GAZE: [
      'Watching mist drift through the Olympic evergreens',
      'Listening to wind move across the pine canopy',
      'Looking out over the quiet crossroads porch',
    ],
  },
  palette: {
    primary: '#3c5c4b',
    secondary: '#d8af57',
    accent: '#7d4a3b',
    wall: '#603e27',
    floor: '#7c5539',
    lampColor: '#ffaa4c',
    skyTint: '#2f4e68',
  },
  SceneComponent: HekateCabinScene,
};
