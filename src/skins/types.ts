import type React from 'react';
import type {
  GeoCoordinates,
  ResidentState,
  SlotName,
  WeatherData,
} from '../engine/types';
import type {
  SlotTransform,
  WorldLayout,
} from '../engine/world/layout';

export type {
  AffordanceTag,
  AnchorNode,
  RoomDef,
  SlotTransform,
  WaypointNode,
  WorldLayout,
} from '../engine/world/layout';

export interface SkinPalette {
  primary: string;
  secondary: string;
  accent: string;
  wall: string;
  floor: string;
  lampColor: string;
  skyTint: string;
}

export interface SkinSceneProps {
  lampsOn: boolean;
  sunAltitudeDeg: number;
  nightFactor: number;
  weather: WeatherData;
  residentState: ResidentState;
  ecoMode?: boolean;
}

export interface HomeSkin {
  id: string;
  name: string;
  locationLabel: string;
  geo: GeoCoordinates;
  worldLayout: WorldLayout;
  slots: Record<SlotName, SlotTransform>;
  flavor: Record<ResidentState, string[]>;
  outdoorFlavor?: Partial<Record<ResidentState, string[]>>;
  palette: SkinPalette;
  SceneComponent: React.FC<SkinSceneProps>;
}
