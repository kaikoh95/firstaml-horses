import type { Horse } from './horse.ts';

export type Draft = { name: string; favouriteFood: string; height: string; weight: string };

export type FieldErrors = Partial<Record<keyof Draft, string>>;

export const emptyDraft = (): Draft => ({ name: '', favouriteFood: '', height: '', weight: '' });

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
