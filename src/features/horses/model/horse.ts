import type { JsonObject } from '../../../lib/json.ts';

export type Horse = {
  id: string;
  name: string | null;
  favouriteFood: string | null;
  height: number | null;
  weight: number | null;
  raw: JsonObject;
  incomplete: boolean;
};

export type HorseDirectory = { horses: Horse[]; rejected: number };

export const PAGE_SIZE = 10;

export const classification = (weight: number | null): 'Horse' | 'Pony' | null =>
  weight === null ? null : weight >= 400 ? 'Horse' : 'Pony';
