import { useEffect, useRef, useState } from 'react';
import { ApiError, createHorseApi, type HorseApi } from './api.ts';
import {
  classification,
  decodeHorse,
  display,
  extraDetails,
  PAGE_SIZE,
  payloadFor,
  type Draft,
  type Horse,
} from './domain.ts';
import { useResource } from './useResource.ts';
import HorseForm from './HorseForm.tsx';

const api = createHorseApi(import.meta.env.VITE_API_BASE_URL || '/api');
type Mode = { kind: 'view' } | { kind: 'create' } | { kind: 'edit'; horse: Horse };
const nameFor = (horse?: Horse) => horse?.name || '-';
const rowsFor = (horse: Horse): Array<[string, unknown]> => [
  ['Name', horse.name],
  ['Classification', classification(horse.weight)],
  ['Weight (kg)', horse.weight],
  ['Height', horse.height],
  ['Favourite food', horse.favouriteFood],
  ['ID', horse.id],
  ...extraDetails(horse),
];

function Mark() {
  return (
    <svg width="26" height="28" viewBox="0 0 32 34" fill="none" aria-hidden="true">
      <path
        d="m10 31 2-11-6-3 4-9 5-2 1-5 6 6 4 6-4 5-5-1-2 14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="11" r="1" fill="currentColor" />
      <path d="m7 17-3 10 6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function ReadStatus({
  resource,
  label,
  disabled = false,
}: {
  resource: { loading: boolean; slow: boolean; error: string; reload: () => void; data: unknown };
  label: string;
  disabled?: boolean;
}) {
  return (
    <>
      {resource.loading && (
        <p className="loading" role="status">
          <span className="spinner" aria-hidden="true" />
          {resource.slow
            ? 'This is taking longer than usual. You can keep waiting.'
            : `Loading ${label}…`}
        </p>
      )}
      {resource.error && (
        <div className="notice error" role="alert">
          <p>{resource.error}</p>
          {Boolean(resource.data) && <p>Showing the last available information.</p>}
          <button onClick={resource.reload} disabled={disabled}>
            Retry {label}
          </button>
        </div>
      )}
    </>
  );
}

function Comparison({
  ids,
  horseApi,
  onClose,
}: {
  ids: [string, string];
  horseApi: HorseApi;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const left = useResource(ids[0], (signal) => horseApi.get(ids[0], signal)),
    right = useResource(ids[1], (signal) => horseApi.get(ids[1], signal));
  useEffect(() => {
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
  const rows = new Map<string, [unknown, unknown]>();
  for (const [index, horse] of [left.data, right.data].entries())
    if (horse)
      for (const [label, value] of rowsFor(horse)) {
        const row = rows.get(label) || [null, null];
        row[index] = value;
        rows.set(label, row);
      }
  return (
    <dialog
      ref={dialog}
      className="comparison"
      aria-labelledby="compare-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="panel-heading">
        <div>
          <span className="eyebrow">SIDE BY SIDE</span>
          <h2 id="compare-title">Compare animals</h2>
        </div>
        <button onClick={onClose} aria-label="Close comparison">
          Close <span aria-hidden="true">×</span>
        </button>
      </div>
      <div className="comparison-status">
        <ReadStatus resource={left} label="first animal" />
        <ReadStatus resource={right} label="second animal" />
      </div>
      <div className="table-scroll">
        <table className="comparison-table">
          <caption className="sr-only">
            Animal details side by side. Unknown fields are shown as a dash.
          </caption>
          <thead>
            <tr>
              <th scope="col">Details</th>
              <th scope="col">{nameFor(left.data || undefined)}</th>
              <th scope="col">{nameFor(right.data || undefined)}</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].map(([label, values]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, index) => (
                  <td key={index}>{display(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </dialog>
  );
}

export default function App() {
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
  const horses = directory.data?.horses || [],
    pageCount = Math.max(1, Math.ceil(horses.length / PAGE_SIZE)),
    currentPage = Math.min(page, pageCount - 1),
    visible = horses.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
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
    setMessage('');
    focusDetails.current = true;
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
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to animal register
      </a>
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark">
            <Mark />
          </span>
          <span>
            Stable<span className="brand-divider">/</span>
            <span className="brand-sub">Animal records</span>
          </span>
        </div>
        <span className="header-note">A little clarity for every animal.</span>
      </header>
      <main id="main">
        <div className="page-heading">
          <div>
            <span className="eyebrow">THE REGISTER</span>
            <h1>Horse register</h1>
            <p>View, update and compare your animals.</p>
          </div>
          <button
            className="primary add-button"
            onClick={() => begin({ kind: 'create' }, null)}
            disabled={saving || mode.kind === 'create'}
          >
            <span aria-hidden="true">＋</span> Add animal
          </button>
        </div>
        {message && (
          <p className="notice success" role="status">
            {message}
          </p>
        )}
        <div className="workspace">
          <section className="panel list-panel" aria-labelledby="list-title">
            <div className="panel-heading">
              <div>
                <h2 id="list-title">
                  Your animals <span className="count">{horses.length}</span>
                </h2>
                <p>Horses and ponies, together.</p>
              </div>
              <button
                className="icon-button"
                aria-label="Refresh animal list"
                title="Refresh animal list"
                disabled={directory.loading || saving}
                onClick={directory.reload}
              >
                ↻
              </button>
            </div>
            <ReadStatus resource={directory} label="animal list" disabled={saving} />
            {Boolean(directory.data?.rejected) && (
              <p className="notice warning" role="status">
                {directory.data!.rejected} record{directory.data!.rejected === 1 ? '' : 's'} could
                not be displayed because IDs were missing or repeated.
              </p>
            )}
            {!directory.loading && !directory.error && !horses.length && (
              <div className="empty-state">
                <span aria-hidden="true">◇</span>
                <h3>A fresh start.</h3>
                <p>Add your first animal to start the register.</p>
              </div>
            )}
            {horses.length > 0 && (
              <>
                <div className="table-scroll">
                  <table className="animal-table">
                    <caption className="sr-only">
                      Animal names and classification, up to ten per page. Select two animals for
                      comparison.
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Class</th>
                        <th scope="col" className="compare-col">
                          Compare
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((horse) => (
                        <tr
                          key={horse.id}
                          className={
                            selectedId === horse.id && mode.kind !== 'create' ? 'active' : ''
                          }
                        >
                          <td>
                            <button
                              className="animal-name"
                              disabled={saving}
                              onClick={() => choose(horse.id)}
                              aria-current={selectedId === horse.id ? 'true' : undefined}
                            >
                              {nameFor(horse)}
                              <span aria-hidden="true">›</span>
                            </button>
                          </td>
                          <td>
                            <span
                              className={
                                'badge ' +
                                (classification(horse.weight)?.toLowerCase() || 'unknown')
                              }
                            >
                              {classification(horse.weight) || '-'}
                            </span>
                          </td>
                          <td className="compare-col">
                            <input
                              type="checkbox"
                              aria-label={`Compare ${nameFor(horse)}`}
                              checked={compared.includes(horse.id)}
                              disabled={
                                saving || (!compared.includes(horse.id) && compared.length === 2)
                              }
                              onChange={() => toggle(horse.id)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="pagination">
                  <span aria-live="polite">
                    {currentPage * PAGE_SIZE + 1}–
                    {Math.min((currentPage + 1) * PAGE_SIZE, horses.length)} of {horses.length}
                  </span>
                  <div>
                    <button
                      aria-label="Previous page"
                      disabled={currentPage === 0 || saving}
                      onClick={() => setPage(currentPage - 1)}
                    >
                      ←
                    </button>
                    <span>
                      Page {currentPage + 1} of {pageCount}
                    </span>
                    <button
                      aria-label="Next page"
                      disabled={currentPage >= pageCount - 1 || saving}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      →
                    </button>
                  </div>
                </div>
              </>
            )}
            <div className="compare-bar">
              <p>
                <strong>{compared.length} of 2 selected</strong>
                <span>Select animals on any page.</span>
              </p>
              <button
                disabled={compared.length !== 2 || saving}
                onClick={() => setCompareOpen(true)}
              >
                Compare animals
              </button>
              {compared.length > 0 && (
                <button className="text-button" onClick={() => setCompared([])} disabled={saving}>
                  Clear
                </button>
              )}
            </div>
          </section>
          <section className="panel details-panel" aria-label="Animal details">
            {mode.kind !== 'view' ? (
              <HorseForm
                key={mode.kind === 'edit' ? mode.horse.id : 'new'}
                horse={mode.kind === 'edit' ? mode.horse : undefined}
                saving={saving}
                error={saveError}
                uncertain={uncertain}
                onSave={save}
                onCancel={() => begin({ kind: 'view' }, mode.kind === 'create' ? null : selectedId)}
                onDirty={setDirty}
              />
            ) : selectedId ? (
              <>
                <ReadStatus resource={details} label="animal details" />
                {details.data && (
                  <>
                    <div className="panel-heading detail-heading">
                      <div>
                        <span className="eyebrow">ANIMAL DETAILS</span>
                        <h2 ref={heading} tabIndex={-1}>
                          {nameFor(details.data)}
                        </h2>
                        <span
                          className={
                            'badge ' +
                            (classification(details.data.weight)?.toLowerCase() || 'unknown')
                          }
                        >
                          {classification(details.data.weight) || '-'}
                        </span>
                      </div>
                      <button
                        disabled={details.loading || Boolean(details.error)}
                        onClick={() => begin({ kind: 'edit', horse: details.data! })}
                      >
                        Edit animal
                      </button>
                    </div>
                    {details.data.incomplete && (
                      <p className="notice warning">
                        Some values were missing or unrecognised. Unknown values are shown as a
                        dash.
                      </p>
                    )}
                    <dl className="detail-grid">
                      {rowsFor(details.data)
                        .filter(([label]) => label !== 'Name')
                        .map(([label, value]) => (
                          <div key={label} className={label === 'ID' ? 'wide' : ''}>
                            <dt>{label}</dt>
                            <dd className={label === 'ID' ? 'identifier' : ''}>{display(value)}</dd>
                          </div>
                        ))}
                    </dl>
                    <p className="detail-footnote">
                      Classification is based on weight. Fields without a known value are shown as
                      “-”.
                    </p>
                  </>
                )}
              </>
            ) : (
              <div className="empty-state details-empty">
                <span className="empty-mark">
                  <Mark />
                </span>
                <span className="eyebrow">THE DETAILS MATTER</span>
                <h2>Choose an animal.</h2>
                <p>Select a name in your register to see the full record, or add someone new.</p>
              </div>
            )}
          </section>
        </div>
        <footer className="page-footer">
          <span>One record. A clearer picture.</span>
          <span>
            Horse ≥ 400 kg <span aria-hidden="true">·</span> Pony &lt; 400 kg
          </span>
        </footer>
      </main>
      {compareOpen && compared.length === 2 && (
        <Comparison
          ids={compared as [string, string]}
          horseApi={api}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </>
  );
}
