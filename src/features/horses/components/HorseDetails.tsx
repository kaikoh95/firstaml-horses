import type { Ref } from 'react';
import type { Resource } from '../../../hooks/useResource.ts';
import ReadStatus from '../../../components/ReadStatus.tsx';
import LoadingPlaceholder from '../../../components/LoadingPlaceholder.tsx';
import BrandMark from '../../../components/BrandMark.tsx';
import { display, type Horse } from '../domain.ts';
import { nameFor, rowsFor } from '../presentation.ts';
import HorseClassification from './HorseClassification.tsx';

type Props = {
  hasSelection: boolean;
  details: Resource<Horse>;
  headingRef?: Ref<HTMLHeadingElement>;
  onEdit: (horse: Horse) => void;
  canEdit?: boolean;
};

export default function HorseDetails({
  hasSelection,
  details,
  headingRef,
  onEdit,
  canEdit = true,
}: Props) {
  return (
    <section
      className="panel details-panel"
      aria-label="Animal details"
      aria-busy={details.loading}
    >
      {hasSelection ? (
        <>
          <ReadStatus resource={details} label="animal details" />
          {details.loading && !details.data && <LoadingPlaceholder variant="details" />}
          {details.data && (
            <>
              <div className="panel-heading detail-heading">
                <div>
                  <span className="eyebrow">ANIMAL DETAILS</span>
                  <h2 ref={headingRef} tabIndex={-1}>
                    {nameFor(details.data)}
                  </h2>
                  <HorseClassification weight={details.data.weight} />
                </div>
                <button
                  disabled={!canEdit || details.loading || Boolean(details.error)}
                  onClick={() => onEdit(details.data!)}
                  aria-haspopup="dialog"
                >
                  Edit animal
                </button>
              </div>
              {details.data.incomplete && (
                <p className="notice warning">
                  Some values were missing or unrecognised. Unknown values are shown as a dash.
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
                Classification is based on weight. Fields without a known value are shown as “-”.
              </p>
            </>
          )}
        </>
      ) : (
        <div className="empty-state details-empty">
          <span className="empty-mark">
            <BrandMark />
          </span>
          <span className="eyebrow">THE DETAILS MATTER</span>
          <h2>Choose an animal.</h2>
          <p>Select a name in your register to see the full record, or add someone new.</p>
        </div>
      )}
    </section>
  );
}
