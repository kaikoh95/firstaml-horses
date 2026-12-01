import { useEffect, useRef, useState } from 'react';
import { ApiError, createHorseApi, type HorseApi } from '../api/horseApi.ts';
import { decodeHorse, payloadFor } from '../api/horseMapper.ts';
import { PAGE_SIZE, type Horse } from '../model/horse.ts';
import { type Draft } from '../model/horseForm.ts';
import { useResource } from '../../../hooks/useResource.ts';

const defaultApi = createHorseApi(import.meta.env.VITE_API_BASE_URL || '/api');
type Mode = { kind: 'view' } | { kind: 'create' } | { kind: 'edit'; horse: Horse };

export function useHorseRegister(api: HorseApi = defaultApi) {
  const directory = useResource('directory', (signal) => api.list(signal));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState<Mode>({ kind: 'view' });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailure, setSaveFailure] = useState<Error | null>(null);
  const [message, setMessage] = useState('');
  const [compared, setCompared] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const details = useResource(selectedId, (signal) => api.get(selectedId!, signal));
  const heading = useRef<HTMLHeadingElement>(null);
  const focusDetails = useRef(false);
  const horses = directory.data?.horses || [];
  const canOpenForm = Boolean(directory.data) && !directory.loading && !saving;
  useEffect(() => {
    if (!dirty && !saving) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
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
    if (next.kind !== 'view' && !canOpenForm) return;
    if (!mayLeave()) return;
    setMode(next);
    setSelectedId(id);
    setDirty(false);
    setSaveFailure(null);
    if (next.kind === 'view') setMessage('');
    focusDetails.current = next.kind === 'view' && id !== selectedId;
  }

  function closeForm() {
    if (!mayLeave()) return;
    setMode({ kind: 'view' });
    setDirty(false);
    setSaveFailure(null);
  }

  function choose(id: string) {
    begin({ kind: 'view' }, id);
  }

  function toggle(id: string) {
    setCompared((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (current.length === 2) return current;
      return [...current, id];
    });
  }

  async function save(draft: Draft) {
    if (saving || mode.kind === 'view' || directory.loading || !directory.data) return;
    const creating = mode.kind === 'create';
    const existing = mode.kind === 'edit' ? mode.horse : undefined;
    setSaving(true);
    setSaveFailure(null);
    setMessage('');
    try {
      const payload = payloadFor(draft, existing);
      // A failed follow-up read must never repeat a confirmed create.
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
      setSaveFailure(error instanceof Error ? error : new Error('Could not save this animal.'));
    } finally {
      setSaving(false);
    }
  }

  return {
    api,
    canOpenForm,
    directory,
    details,
    selectedId,
    page,
    mode,
    saving,
    saveError: saveFailure?.message || '',
    uncertain: saveFailure instanceof ApiError && saveFailure.uncertainWrite,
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
