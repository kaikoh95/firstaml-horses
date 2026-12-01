import { readJsonObject, type JsonObject } from '../../../lib/json.ts';
import { classification, type Horse } from '../model/horse.ts';

export function display(value: unknown): string {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'string') return value.trim() ? value : '-';
  if (typeof value === 'object') return JSON.stringify(value);
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint' ||
    typeof value === 'symbol'
  )
    return String(value);
  return '-';
}

export function extraDetails(horse: Horse): Array<[string, unknown]> {
  const rows: Array<[string, unknown]> = [];
  const visit = (value: JsonObject, prefix = '') => {
    for (const [key, field] of Object.entries(value)) {
      const path = prefix ? prefix + '.' + key : key;
      if (
        [
          'id',
          'name',
          'profile.favouriteFood',
          'profile.physical.height',
          'profile.physical.weight',
        ].includes(path)
      )
        continue;
      const nested = readJsonObject(field);
      if (nested) visit(nested, path);
      else if (!['profile', 'profile.physical'].includes(path)) rows.push([path, field]);
    }
  };
  visit(horse.raw);
  return rows;
}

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
