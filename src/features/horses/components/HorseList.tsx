import type { Resource } from '../../../hooks/useResource.ts';
import ReadStatus from '../../../components/ReadStatus.tsx';
import LoadingPlaceholder from '../../../components/LoadingPlaceholder.tsx';
import { PAGE_SIZE, type HorseDirectory } from '../domain.ts';
import { nameFor } from '../presentation.ts';
import HorseClassification from './HorseClassification.tsx';

type Props = {
  directory: Resource<HorseDirectory>;
  page: number;
  selectedId: string | null;
  compared: string[];
  saving: boolean;
  onSelect: (id: string) => void;
  onPageChange: (page: number) => void;
  onToggleComparison: (id: string) => void;
  onCompare: () => void;
  onClearComparison: () => void;
};

export default function HorseList({
  directory,
  page,
  selectedId,
  compared,
  saving,
  onSelect,
  onPageChange,
  onToggleComparison,
  onCompare,
  onClearComparison,
}: Props) {
  const horses = directory.data?.horses || [];
  const pageCount = Math.max(1, Math.ceil(horses.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = horses.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  return (
    <section
      className="panel list-panel"
      aria-labelledby="list-title"
      aria-busy={directory.loading}
    >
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
      {directory.loading && !directory.data && <LoadingPlaceholder variant="list" />}
      {Boolean(directory.data?.rejected) && (
        <p className="notice warning" role="status">
          {directory.data!.rejected} record{directory.data!.rejected === 1 ? '' : 's'} could not be
          displayed because IDs were missing or repeated.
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
                  <tr key={horse.id} className={selectedId === horse.id ? 'active' : ''}>
                    <td>
                      <button
                        className="animal-name"
                        disabled={saving}
                        onClick={() => onSelect(horse.id)}
                        aria-current={selectedId === horse.id ? 'true' : undefined}
                      >
                        {nameFor(horse)}
                        <span aria-hidden="true">›</span>
                      </button>
                    </td>
                    <td>
                      <HorseClassification weight={horse.weight} />
                    </td>
                    <td className="compare-col">
                      <label className="compare-toggle">
                        <input
                          type="checkbox"
                          aria-label={`Compare ${nameFor(horse)}`}
                          checked={compared.includes(horse.id)}
                          disabled={
                            saving || (!compared.includes(horse.id) && compared.length === 2)
                          }
                          onChange={() => onToggleComparison(horse.id)}
                        />
                      </label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <span aria-live="polite">
              {currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, horses.length)}{' '}
              of {horses.length}
            </span>
            <div>
              <button
                aria-label="Previous page"
                disabled={currentPage === 0 || saving}
                onClick={() => onPageChange(currentPage - 1)}
              >
                ←
              </button>
              <span>
                Page {currentPage + 1} of {pageCount}
              </span>
              <button
                aria-label="Next page"
                disabled={currentPage >= pageCount - 1 || saving}
                onClick={() => onPageChange(currentPage + 1)}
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
        <button disabled={compared.length !== 2 || saving} onClick={() => onCompare()}>
          Compare animals
        </button>
        {compared.length > 0 && (
          <button className="text-button" onClick={() => onClearComparison()} disabled={saving}>
            Clear
          </button>
        )}
      </div>
    </section>
  );
}
