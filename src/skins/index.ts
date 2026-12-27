import type { HomeSkin } from './types';
import { corfuVillaSkin } from './corfuVilla';
import { hekateCabinSkin } from './hekateCabin';

export const HOME_SKINS: HomeSkin[] = [corfuVillaSkin, hekateCabinSkin];

export function getSkinById(id: string): HomeSkin {
  return HOME_SKINS.find((s) => s.id === id) ?? HOME_SKINS[0];
}
