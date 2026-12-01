import clsx from 'clsx';
import ui from '../../../../styles/primitives.module.css';
import styles from './HorseDetails.module.css';
import type { Ref } from 'react';
import type { Resource } from '../../../../hooks/useResource.ts';
import ReadStatus from '../../../../components/ReadStatus/ReadStatus.tsx';
import LoadingPlaceholder from '../../../../components/LoadingPlaceholder/LoadingPlaceholder.tsx';
import BrandMark from '../../../../components/BrandMark/BrandMark.tsx';
import { display } from '../horsePresentation.ts';
import { type Horse } from '../../model/horse.ts';
import { nameFor, rowsFor } from '../horsePresentation.ts';
import HorseClassification from '../HorseClassification/HorseClassification.tsx';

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
      className={clsx(ui.panel, styles.detailsPanel)}
      aria-label="Animal details"
      aria-busy={details.loading}
    >
      {hasSelection ? (
        <>
          <ReadStatus resource={details} label="animal details" />
          {details.loading && !details.data && <LoadingPlaceholder variant="details" />}
          {details.data && (
            <>
              <div className={clsx(ui.panelHeading, styles.detailHeading)}>
                <div>
                  <span className={clsx(ui.eyebrow, styles.eyebrow)}>ANIMAL DETAILS</span>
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
                <p className={clsx(ui.notice, ui.warning)}>
                  Some values were missing or unrecognised. Unknown values are shown as a dash.
                </p>
              )}
              <dl className={styles.detailGrid}>
                {rowsFor(details.data)
                  .filter(([label]) => label !== 'Name')
                  .map(([label, value]) => (
                    <div key={label} className={label === 'ID' ? styles.wide : ''}>
                      <dt>{label}</dt>
                      <dd className={label === 'ID' ? styles.identifier : ''}>{display(value)}</dd>
                    </div>
                  ))}
              </dl>
              <p className={styles.detailFootnote}>
                Classification is based on weight. Fields without a known value are shown as “-”.
              </p>
            </>
          )}
        </>
      ) : (
        <div className={clsx(ui.emptyState, styles.detailsEmpty)}>
          <span className={styles.emptyMark}>
            <BrandMark />
          </span>
          <span className={clsx(ui.eyebrow, styles.eyebrow)}>THE DETAILS MATTER</span>
          <h2>Choose an animal.</h2>
          <p>Select a name in your register to see the full record, or add someone new.</p>
        </div>
      )}
    </section>
  );
}
