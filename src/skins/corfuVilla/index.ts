import {
  slotsFromWorldLayout,
  type WorldLayout,
} from '../../engine/world/layout';
import type { HomeSkin } from '../types';
import { CorfuVillaScene } from './CorfuVillaScene';

const corfuLayout: WorldLayout = {
  rooms: [
    {
      id: 'bedroom-alcove',
      name: 'Bedroom Alcove',
      isOutdoor: false,
      bounds: { min: [-5.6, -3.5], max: [-2.0, 3.2] },
    },
    {
      id: 'living-kitchen',
      name: 'Living & Kitchen',
      isOutdoor: false,
      bounds: { min: [-2.0, -3.5], max: [2.2, 3.2] },
    },
    {
      id: 'sea-terrace',
      name: 'Sea Terrace',
      isOutdoor: true,
      bounds: { min: [2.2, -3.5], max: [5.6, 3.2] },
    },
  ],
  anchors: [
    {
      id: 'anchor-bed',
      roomId: 'bedroom-alcove',
      slot: 'bed',
      position: [-4.1, 0.48, 1.85],
      rotationY: Math.PI / 2,
      affordances: ['sleep'],
    },
    {
      id: 'anchor-window-indoor',
      roomId: 'bedroom-alcove',
      slot: 'window',
      position: [-3.8, 0, -2.55],
      rotationY: Math.PI,
      affordances: ['window', 'stretch'],
    },
    {
      id: 'anchor-stove',
      roomId: 'living-kitchen',
      slot: 'stove',
      position: [-1.05, 0, -2.05],
      rotationY: Math.PI,
      affordances: ['cook'],
    },
    {
      id: 'anchor-counter',
      roomId: 'living-kitchen',
      slot: 'counter',
      position: [0.55, 0, -2.05],
      rotationY: Math.PI,
      affordances: ['brew'],
    },
    {
      id: 'anchor-table',
      roomId: 'living-kitchen',
      slot: 'table',
      position: [-0.55, 0, -0.35],
      rotationY: Math.PI,
      affordances: ['eat'],
    },
    {
      id: 'anchor-couch',
      roomId: 'living-kitchen',
      slot: 'couch',
      position: [0.25, 0, 1.8],
      rotationY: -Math.PI / 2,
      affordances: ['watch_tv'],
    },
    {
      id: 'anchor-armchair',
      roomId: 'living-kitchen',
      slot: 'armchair',
      position: [1.35, 0, 2.05],
      rotationY: -Math.PI * 0.65,
      affordances: ['read'],
    },
    {
      id: 'anchor-terrace-lounger',
      roomId: 'sea-terrace',
      position: [4.1, 0.2, 0.75],
      rotationY: -Math.PI * 0.22,
      affordances: ['read', 'window', 'stretch', 'outdoor'],
    },
  ],
  waypoints: [
    {
      id: 'wp-bedroom',
      roomId: 'bedroom-alcove',
      position: [-3.1, 0, 0.0],
      neighbors: ['anchor-bed', 'anchor-window-indoor', 'wp-arch-bedroom'],
    },
    {
      id: 'wp-arch-bedroom',
      roomId: 'living-kitchen',
      position: [-2.0, 0, 0.0],
      neighbors: ['wp-bedroom', 'wp-living'],
    },
    {
      id: 'wp-living',
      roomId: 'living-kitchen',
      position: [0.35, 0, 0.45],
      neighbors: [
        'wp-arch-bedroom',
        'wp-arch-terrace',
        'anchor-stove',
        'anchor-counter',
        'anchor-table',
        'anchor-couch',
        'anchor-armchair',
      ],
    },
    {
      id: 'wp-arch-terrace',
      roomId: 'sea-terrace',
      position: [2.2, 0, -0.1],
      neighbors: ['wp-living', 'wp-terrace'],
    },
    {
      id: 'wp-terrace',
      roomId: 'sea-terrace',
      position: [3.15, 0, -0.1],
      neighbors: ['wp-arch-terrace', 'anchor-terrace-lounger'],
    },
  ],
};

export const corfuVillaSkin: HomeSkin = {
  id: 'corfu-villa',
  name: 'Ionian Cliff Villa',
  locationLabel: 'Corfu, Greece',
  geo: {
    lat: 39.6243,
    lon: 19.9217,
    timezone: 'Europe/Athens',
  },
  worldLayout: corfuLayout,
  slots: slotsFromWorldLayout(corfuLayout),
  flavor: {
    SLEEP: [
      'Dreaming in the quiet alcove to Ionian waves',
      'Sleeping beneath cool Aegean cotton',
      'Resting peacefully with sea breeze through the arch',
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
      'Taking an unhurried lunch in the sunlit kitchen',
    ],
    READ: [
      'Lost in a chapter in the sunlit living nook',
      'Curled in linen with a paperback',
      'Turning pages beside the arched terrace doorway',
    ],
    WATCH_TV: [
      'Unwinding on the linen couch for an episode',
      'Laughing softly at late-night animation',
      'Cozying up on the cushions for TV time',
    ],
    STRETCH: [
      'Stretching gently beside the arched sea window',
      'Taking slow breaths in the sunlit alcove',
      'Loosening shoulders in the morning breeze',
    ],
    WINDOW_GAZE: [
      'Watching sailboats through the arched sea-breeze window',
      'Listening to cicadas and waves from the alcove',
      'Admiring the Ionian horizon from indoors',
    ],
  },
  outdoorFlavor: {
    READ: [
      'Reading beneath the bougainvillea pergola',
      'Turning pages with coastal air drifting off the sea',
    ],
    STRETCH: [
      'Stretching under the sunlit terrace pergola',
      'Taking slow breaths in the cliffside breeze',
    ],
    WINDOW_GAZE: [
      'Taking in the salt breeze on the cliff terrace',
      'Watching sailboats cross the sapphire Ionian Sea',
      'Admiring magenta bougainvillea in the coastal light',
    ],
    BREW_DRINK: [
      'Sipping iced lemon coffee on the shaded terrace',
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
