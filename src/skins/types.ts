import type React from 'react';
import type {
  GeoCoordinates,
  ResidentState,
  SlotName,
  WeatherData,
} from '../engine/types';

export interface SlotTransform {
  position: [number, number, number];
  rotationY: number;
}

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
}

export interface HomeSkin {
  id: string;
  name: string;
  locationLabel: string;
  geo: GeoCoordinates;
  slots: Record<SlotName, SlotTransform>;
  flavor: Record<ResidentState, string[]>;
  palette: SkinPalette;
  SceneComponent: React.FC<SkinSceneProps>;
}
