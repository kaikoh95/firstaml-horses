import { classification, extraDetails, type Horse } from './domain.ts';

export const nameFor = (horse?: Horse) => horse?.name || '-';
export const rowsFor = (horse: Horse): Array<[string, unknown]> => [
  ['Name', horse.name],
  ['Classification', classification(horse.weight)],
  ['Weight (kg)', horse.weight],
  ['Height', horse.height],
  ['Favourite food', horse.favouriteFood],
  ['ID', horse.id],
  ...extraDetails(horse),
];
