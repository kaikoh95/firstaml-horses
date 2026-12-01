import { useRef, useState, type FormEvent } from 'react';
import {
  classification,
  draftFor,
  emptyDraft,
  validateDraft,
  type Draft,
  type FieldErrors,
  type Horse,
} from '../domain.ts';

export default function HorseForm({
  horse,
  saving,
  error,
  uncertain,
  onSave,
  onCancel,
  onDirty,
}: {
  horse?: Horse;
  saving: boolean;
  error: string;
  uncertain: boolean;
  onSave: (draft: Draft) => void;
  onCancel: () => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => (horse ? draftFor(horse) : emptyDraft())),
    [errors, setErrors] = useState<FieldErrors>({});
  const form = useRef<HTMLFormElement>(null),
    initial = useRef(JSON.stringify(draft));
  function change(field: keyof Draft, value: string) {
    const next = { ...draft, [field]: value };
    setDraft(next);
    onDirty(JSON.stringify(next) !== initial.current);
    setErrors((current) => ({ ...current, [field]: undefined }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = validateDraft(draft);
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    onSave(draft);
  }
  const preview =
    draft.weight.trim() && !validateDraft(draft).weight
      ? classification(Number(draft.weight))
      : null;
  return (
    <form className="horse-form" ref={form} onSubmit={submit} noValidate>
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{horse ? 'UPDATE RECORD' : 'NEW RECORD'}</span>
          <h2 id="animal-form-title">{horse ? 'Edit animal' : 'Add animal'}</h2>
        </div>
        <button type="button" disabled={saving} onClick={onCancel} aria-label="Close form">
          Close <span aria-hidden="true">×</span>
        </button>
      </div>
      <p className="form-intro">Only a name is required. Leave other fields blank when unknown.</p>
      {error && (
        <div className="notice error" role="alert">
          <strong>Could not confirm the save.</strong>
          <p>{error}</p>
          {uncertain && (
            <p>
              The request may have reached the server. Refresh and check the list before saving
              again to avoid duplicates.
            </p>
          )}
        </div>
      )}
      {(['name', 'favouriteFood', 'height', 'weight'] as const).map((field) => (
        <label className="field" key={field}>
          <span>
            {
              {
                name: 'Name',
                favouriteFood: 'Favourite food',
                height: 'Height',
                weight: 'Weight (kg)',
              }[field]
            }{' '}
            {field === 'name' ? <small>Required</small> : <small>Optional</small>}
          </span>
          <input
            name={field}
            value={draft[field]}
            inputMode={field === 'height' || field === 'weight' ? 'decimal' : undefined}
            autoComplete="off"
            disabled={saving}
            aria-required={field === 'name'}
            aria-invalid={Boolean(errors[field])}
            aria-describedby={
              errors[field]
                ? field + '-error'
                : field === 'weight'
                  ? 'classification-help'
                  : undefined
            }
            onChange={(event) => change(field, event.target.value)}
          />
          {errors[field] && (
            <span className="field-error" id={field + '-error'}>
              {errors[field]}
            </span>
          )}
        </label>
      ))}
      <p className="form-hint" id="classification-help">
        Classification: <strong>{preview || '-'}</strong>. Horses weigh 400 kg or more; ponies weigh
        less.
      </p>
      <div className="form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? 'Saving…' : horse ? 'Save changes' : 'Add animal'}
        </button>
        <button type="button" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
