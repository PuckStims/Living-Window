import {
  slotsFromWorldLayout,
  type WorldLayout,
} from '../../engine/world/layout';
import type { HomeSkin } from '../types';
import { HekateCabinScene } from './HekateCabinScene';

const hekateLayout: WorldLayout = {
  rooms: [
    {
      id: 'kitchen-nook',
      name: 'Kitchen & Alcove',
      isOutdoor: false,
      bounds: { min: [-5.6, -3.5], max: [-1.6, 3.2] },
    },
    {
      id: 'hearth-hall',
      name: 'Hearth Hall',
      isOutdoor: false,
      bounds: { min: [-1.6, -3.5], max: [2.3, 3.2] },
    },
    {
      id: 'woodland-porch',
      name: 'Woodland Porch',
      isOutdoor: true,
      bounds: { min: [2.3, -3.5], max: [5.6, 3.2] },
    },
  ],
  anchors: [
    {
      id: 'anchor-stove',
      roomId: 'kitchen-nook',
      slot: 'stove',
      position: [-4.1, 0, -2.5],
      rotationY: -Math.PI / 2,
      affordances: ['cook'],
    },
    {
      id: 'anchor-counter',
      roomId: 'kitchen-nook',
      slot: 'counter',
      position: [-4.1, 0, -1.05],
      rotationY: -Math.PI / 2,
      affordances: ['brew'],
    },
    {
      id: 'anchor-table',
      roomId: 'kitchen-nook',
      slot: 'table',
      position: [-2.65, 0, -1.85],
      rotationY: -Math.PI / 2,
      affordances: ['eat'],
    },
    {
      id: 'anchor-bed',
      roomId: 'kitchen-nook',
      slot: 'bed',
      position: [-4.15, 0.48, 2.05],
      rotationY: Math.PI / 2,
      affordances: ['sleep'],
    },
    {
      id: 'anchor-window',
      roomId: 'hearth-hall',
      slot: 'window',
      position: [0.4, 0, -2.6],
      rotationY: Math.PI,
      affordances: ['window', 'stretch'],
    },
    {
      id: 'anchor-armchair',
      roomId: 'hearth-hall',
      slot: 'armchair',
      position: [1.35, 0, -1.15],
      rotationY: -Math.PI * 0.42,
      affordances: ['read'],
    },
    {
      id: 'anchor-couch',
      roomId: 'hearth-hall',
      slot: 'couch',
      position: [0.45, 0, 1.85],
      rotationY: -Math.PI / 2,
      affordances: ['watch_tv'],
    },
    {
      id: 'anchor-porch-chair',
      roomId: 'woodland-porch',
      position: [4.05, 0.08, 0.85],
      rotationY: -Math.PI * 0.35,
      affordances: ['read', 'window', 'stretch', 'outdoor'],
    },
  ],
  waypoints: [
    {
      id: 'wp-kitchen',
      roomId: 'kitchen-nook',
      position: [-2.85, 0, 0.0],
      neighbors: [
        'anchor-stove',
        'anchor-counter',
        'anchor-table',
        'anchor-bed',
        'wp-door-kitchen',
      ],
    },
    {
      id: 'wp-door-kitchen',
      roomId: 'hearth-hall',
      position: [-1.6, 0, 0.0],
      neighbors: ['wp-kitchen', 'wp-hearth'],
    },
    {
      id: 'wp-hearth',
      roomId: 'hearth-hall',
      position: [0.35, 0, 0.0],
      neighbors: [
        'wp-door-kitchen',
        'wp-door-porch',
        'anchor-window',
        'anchor-armchair',
        'anchor-couch',
      ],
    },
    {
      id: 'wp-door-porch',
      roomId: 'woodland-porch',
      position: [2.3, 0, 0.0],
      neighbors: ['wp-hearth', 'wp-porch'],
    },
    {
      id: 'wp-porch',
      roomId: 'woodland-porch',
      position: [3.15, 0, 0.0],
      neighbors: ['wp-door-porch', 'anchor-porch-chair'],
    },
  ],
};

export const hekateCabinSkin: HomeSkin = {
  id: 'hekate-cabin',
  name: 'Crossroads Timber Cabin',
  locationLabel: 'Olympic Peninsula, WA',
  geo: {
    lat: 47.8021,
    lon: -123.6044,
    timezone: 'America/Los_Angeles',
  },
  worldLayout: hekateLayout,
  slots: slotsFromWorldLayout(hekateLayout),
  flavor: {
    SLEEP: [
      'Sleeping soundly while rain-scented pines rustle',
      'Curled beneath a mossy patchwork quilt in the alcove',
      'Resting quietly beside the warm cedar wall',
    ],
    BREW_DRINK: [
      'Steeping mugwort and wild blackberry leaf tea',
      'Warming spiced cider in a copper kettle',
      'Pouring roasted hazelnut coffee into stoneware',
    ],
    COOK: [
      'Simmering forest mushroom & thyme stew',
      'Baking rosemary skillet bread on the cast-iron range',
      'Tending a fragrant pot of root vegetable soup',
    ],
    EAT: [
      'Enjoying hot stew and crusty bread in the kitchen nook',
      'Sharing a quiet cabin meal by timber light',
      'Warming hands around a wooden bowl',
    ],
    READ: [
      'Reading tucked beside the crackling woodstove',
      'Lost in a fantasy chapter under amber lamplight',
      'Savoring a cozy chapter in Hearth Hall',
    ],
    WATCH_TV: [
      'Settled into the sage couch for an episode',
      'Catching animated comedies on a quiet evening',
      'Relaxing on the plush cushions with TV glow',
    ],
    STRETCH: [
      'Stretching gently beneath the cedar rafters',
      'Rolling shoulders near the warm woodstove',
      'Taking slow breaths by the paned timber window',
    ],
    WINDOW_GAZE: [
      'Watching mist drift past the paned cabin window',
      'Listening to wind in the pines from Hearth Hall',
      'Looking out toward the evergreen clearing',
    ],
  },
  outdoorFlavor: {
    READ: [
      'Reading in the cool evergreen air on the porch',
      'Turning pages under the timber porch roof',
    ],
    STRETCH: [
      'Taking deep woodland breaths out on the porch',
      'Stretching on the mossy cedar deck',
    ],
    WINDOW_GAZE: [
      'Sitting on the cedar porch as mist drifts through the pines',
      'Listening to wind move across the evergreen canopy',
      'Looking out over the quiet crossroads deck',
    ],
    BREW_DRINK: [
      'Warming hands around spiced tea on the porch',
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
