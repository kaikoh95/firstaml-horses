export type JsonObject = Record<string, unknown>;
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
export type Draft = { name: string; favouriteFood: string; height: string; weight: string };
export type FieldErrors = Partial<Record<keyof Draft, string>>;
export const PAGE_SIZE = 10;
export const emptyDraft = (): Draft => ({ name: '', favouriteFood: '', height: '', weight: '' });
export const object = (value: unknown): JsonObject | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
const string = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null;
const number = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

export function decodeHorse(value: unknown): Horse {
  const raw = object(value);
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim())
    throw Error('The API returned an animal without a valid ID.');
  const profile = object(raw.profile),
    physical = object(profile?.physical);
  const height = number(physical?.height),
    weight = number(physical?.weight);
  return {
    id: raw.id,
    name: string(raw.name),
    favouriteFood: string(profile?.favouriteFood),
    height,
    weight,
    raw,
    incomplete:
      !string(raw.name) ||
      (raw.profile != null && !profile) ||
      (profile?.favouriteFood != null && typeof profile.favouriteFood !== 'string') ||
      (profile?.physical != null && !physical) ||
      (physical?.height != null && height === null) ||
      (physical?.weight != null && weight === null),
  };
}
export function decodeDirectory(value: unknown): HorseDirectory {
  if (!Array.isArray(value)) throw Error('The API returned an invalid animal list.');
  const horses: Horse[] = [],
    ids = new Set<string>();
  let rejected = 0;
  for (const entry of value) {
    try {
      const horse = decodeHorse(entry);
      if (ids.has(horse.id)) {
        rejected++;
        continue;
      }
      ids.add(horse.id);
      horses.push(horse);
    } catch {
      rejected++;
    }
  }
  return { horses, rejected };
}
export const classification = (weight: number | null): 'Horse' | 'Pony' | null =>
  weight === null ? null : weight >= 400 ? 'Horse' : 'Pony';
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
export const draftFor = (horse: Horse): Draft => ({
  name: horse.name || '',
  favouriteFood: horse.favouriteFood || '',
  height: horse.height === null ? '' : String(horse.height),
  weight: horse.weight === null ? '' : String(horse.weight),
});

export function validateDraft(draft: Draft): FieldErrors {
  const errors: FieldErrors = {};
  if (!draft.name.trim()) errors.name = 'Enter a name.';
  for (const field of ['height', 'weight'] as const) {
    const text = draft[field].trim();
    if (
      text &&
      (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ||
        !Number.isFinite(Number(text)) ||
        Number(text) < 0)
    )
      errors[field] = 'Enter a finite number of 0 or more, or leave blank.';
  }
  return errors;
}
export function payloadFor(draft: Draft, existing?: Horse): JsonObject {
  if (Object.keys(validateDraft(draft)).length) throw Error('Correct the form before saving.');
  const { id: _id, ...raw } = existing?.raw || {};
  const profile = object(raw.profile) || {},
    physical = object(profile.physical) || {};
  const optionalPresent = Boolean(
    draft.favouriteFood.trim() || draft.height.trim() || draft.weight.trim(),
  );
  const payload: JsonObject = { ...raw, name: draft.name.trim() };
  if (existing || optionalPresent)
    payload.profile = {
      ...profile,
      favouriteFood: draft.favouriteFood.trim() || null,
      physical: {
        ...physical,
        height: draft.height.trim() ? Number(draft.height) : null,
        weight: draft.weight.trim() ? Number(draft.weight) : null,
      },
    };
  return payload;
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
      const nested = object(field);
      if (nested) visit(nested, path);
      else if (!['profile', 'profile.physical'].includes(path)) rows.push([path, field]);
    }
  };
  visit(horse.raw);
  return rows;
}
