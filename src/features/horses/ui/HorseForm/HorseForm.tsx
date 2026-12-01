import { PanelHeader } from '../../../../components/Panel/Panel.tsx';
import Heading from '../../../../components/Heading/Heading.tsx';
import Button from '../../../../components/Button/Button.tsx';
import Notice from '../../../../components/Notice/Notice.tsx';
import ui from '../../../../styles/primitives.module.css';
import styles from './HorseForm.module.css';
import { useRef, useState, type FormEvent } from 'react';
import { classification, type Horse } from '../../model/horse.ts';
import {
  draftFor,
  emptyDraft,
  validateDraft,
  type Draft,
  type FieldErrors,
} from '../../model/horseForm.ts';

const fields = [
  { name: 'name', label: 'Name' },
  { name: 'favouriteFood', label: 'Favourite food' },
  { name: 'height', label: 'Height' },
  { name: 'weight', label: 'Weight (kg)' },
] as const;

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
  const [draft, setDraft] = useState<Draft>(() => (horse ? draftFor(horse) : emptyDraft()));
  const [errors, setErrors] = useState<FieldErrors>({});
  const form = useRef<HTMLFormElement>(null);
  const initial = useRef(JSON.stringify(draft));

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
    <form className={styles.horseForm} ref={form} onSubmit={submit} noValidate>
      <PanelHeader className={styles.panelHeading}>
        <div>
          <span className={ui.eyebrow}>{horse ? 'UPDATE RECORD' : 'NEW RECORD'}</span>
          <Heading id="animal-form-title">{horse ? 'Edit animal' : 'Add animal'}</Heading>
        </div>
        <Button type="button" disabled={saving} onClick={onCancel} aria-label="Close form">
          Close <span aria-hidden="true">×</span>
        </Button>
      </PanelHeader>
      <p className={styles.formIntro}>
        Only a name is required. Leave other fields blank when unknown.
      </p>
      {error && (
        <Notice role="alert" tone="error">
          <strong>Could not confirm the save.</strong>
          <p>{error}</p>
          {uncertain && (
            <p>
              The request may have reached the server. Refresh and check the list before saving
              again to avoid duplicates.
            </p>
          )}
        </Notice>
      )}
      {fields.map(({ name: field, label }) => (
        <label className={styles.field} key={field}>
          <span>
            {label} {field === 'name' ? <small>Required</small> : <small>Optional</small>}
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
            <span className={styles.fieldError} id={field + '-error'}>
              {errors[field]}
            </span>
          )}
        </label>
      ))}
      <p className={styles.formHint} id="classification-help">
        Classification: <strong>{preview || '-'}</strong>. Horses weigh 400 kg or more; ponies weigh
        less.
      </p>
      <div className={styles.formActions}>
        <Button type="submit" disabled={saving} variant="primary">
          {saving ? 'Saving…' : horse ? 'Save changes' : 'Add animal'}
        </Button>
        <Button type="button" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
