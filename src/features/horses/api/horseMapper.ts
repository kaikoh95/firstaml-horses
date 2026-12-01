import { readJsonObject, type JsonObject } from '../../../lib/json.ts';
import type { Horse, HorseDirectory } from '../model/horse.ts';
import { validateDraft, type Draft } from '../model/horseForm.ts';

const readNonBlankString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null;

const readNonNegativeNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

export function decodeHorse(value: unknown): Horse {
  const raw = readJsonObject(value);
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim())
    throw Error('The API returned an animal without a valid ID.');
  const profile = readJsonObject(raw.profile);
  const physical = readJsonObject(profile?.physical);
  const height = readNonNegativeNumber(physical?.height);
  const weight = readNonNegativeNumber(physical?.weight);
  return {
    id: raw.id,
    name: readNonBlankString(raw.name),
    favouriteFood: readNonBlankString(profile?.favouriteFood),
    height,
    weight,
    raw,
    incomplete:
      !readNonBlankString(raw.name) ||
      (raw.profile != null && !profile) ||
      (profile?.favouriteFood != null && typeof profile.favouriteFood !== 'string') ||
      (profile?.physical != null && !physical) ||
      (physical?.height != null && height === null) ||
      (physical?.weight != null && weight === null),
  };
}

export function decodeDirectory(value: unknown): HorseDirectory {
  if (!Array.isArray(value)) throw Error('The API returned an invalid animal list.');
  const horses: Horse[] = [];
  const ids = new Set<string>();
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

export function payloadFor(draft: Draft, existing?: Horse): JsonObject {
  if (Object.keys(validateDraft(draft)).length) throw Error('Correct the form before saving.');
  const { id: _id, ...raw } = existing?.raw || {};
  const profile = readJsonObject(raw.profile) || {};
  const physical = readJsonObject(profile.physical) || {};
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
