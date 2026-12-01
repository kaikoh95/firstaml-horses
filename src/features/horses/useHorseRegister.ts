import { useEffect, useRef, useState } from 'react';
import { ApiError, createHorseApi, type HorseApi } from './api.ts';
import { decodeHorse, PAGE_SIZE, payloadFor, type Draft, type Horse } from './domain.ts';
import { useResource } from '../../hooks/useResource.ts';

const defaultApi = createHorseApi(import.meta.env.VITE_API_BASE_URL || '/api');
type Mode = { kind: 'view' } | { kind: 'create' } | { kind: 'edit'; horse: Horse };

// One feature owns selection, pagination, form transitions and confirmed writes.
// Components receive data and callbacks; they do not coordinate each other.
export function useHorseRegister(api: HorseApi = defaultApi) {
  const directory = useResource('directory', (signal) => api.list(signal));
  const [selectedId, setSelectedId] = useState<string | null>(null),
    [page, setPage] = useState(0),
    [mode, setMode] = useState<Mode>({ kind: 'view' }),
    [dirty, setDirty] = useState(false),
    [saving, setSaving] = useState(false),
    [saveError, setSaveError] = useState(''),
    [uncertain, setUncertain] = useState(false),
    [message, setMessage] = useState(''),
    [compared, setCompared] = useState<string[]>([]),
    [compareOpen, setCompareOpen] = useState(false);
  const details = useResource(selectedId, (signal) => api.get(selectedId!, signal));
  const heading = useRef<HTMLHeadingElement>(null),
    focusDetails = useRef(false);
  const horses = directory.data?.horses || [];
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || saving) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty, saving]);
  useEffect(() => {
    if (focusDetails.current && mode.kind === 'view' && details.data?.id === selectedId) {
      heading.current?.focus({ preventScroll: true });
      if (innerWidth < 880) heading.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      focusDetails.current = false;
    }
  }, [selectedId, details.data?.id, mode.kind]);
  function mayLeave() {
    return !saving && (!dirty || confirm('Discard the unsaved changes to this animal?'));
  }
  function begin(next: Mode, id: string | null = selectedId) {
    if (!mayLeave()) return;
    setMode(next);
    setSelectedId(id);
    setDirty(false);
    setSaveError('');
    setUncertain(false);
    if (next.kind === 'view') setMessage('');
    focusDetails.current = next.kind === 'view' && id !== selectedId;
  }
  function closeForm() {
    if (!mayLeave()) return;
    setMode({ kind: 'view' });
    setDirty(false);
    setSaveError('');
    setUncertain(false);
  }
  function choose(id: string) {
    begin({ kind: 'view' }, id);
  }
  function toggle(id: string) {
    setCompared((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : current.length < 2
          ? [...current, id]
          : current,
    );
  }
  async function save(draft: Draft) {
    if (saving || mode.kind === 'view') return;
    const creating = mode.kind === 'create',
      existing = mode.kind === 'edit' ? mode.horse : undefined;
    setSaving(true);
    setSaveError('');
    setUncertain(false);
    setMessage('');
    try {
      const payload = payloadFor(draft, existing);
      // Once creation is confirmed, use its ID immediately. A failed subsequent
      // read must never cause a second create request.
      const horse = creating
        ? decodeHorse({ ...payload, id: await api.create(payload) })
        : await api.update(existing!.id, payload);
      const index = horses.findIndex((item) => item.id === horse.id);
      const next =
        index < 0
          ? [...horses, horse]
          : horses.map((item) => (item.id === horse.id ? horse : item));
      directory.replace({ horses: next, rejected: directory.data?.rejected || 0 });
      details.replace(horse, horse.id);
      setSelectedId(horse.id);
      setPage(Math.floor((index < 0 ? next.length - 1 : index) / PAGE_SIZE));
      setMode({ kind: 'view' });
      setDirty(false);
      setMessage(creating ? 'Animal added.' : 'Changes saved.');
      focusDetails.current = true;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save this animal.');
      setUncertain(error instanceof ApiError && error.uncertainWrite);
    } finally {
      setSaving(false);
    }
  }
  return {
    api,
    directory,
    details,
    selectedId,
    page,
    mode,
    saving,
    saveError,
    uncertain,
    message,
    compared,
    compareOpen,
    heading,
    add: () => begin({ kind: 'create' }),
    edit: (horse: Horse) => begin({ kind: 'edit', horse }),
    choose,
    toggle,
    closeForm,
    save,
    markDirty: setDirty,
    changePage: setPage,
    clearComparison: () => setCompared([]),
    openComparison: () => setCompareOpen(true),
    closeComparison: () => setCompareOpen(false),
  };
}
