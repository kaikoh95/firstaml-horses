import type { Ref } from 'react';
import clsx from 'clsx';
import Panel, { PanelHeader } from '../../../../components/Panel/Panel.tsx';
import Heading from '../../../../components/Heading/Heading.tsx';
import Button from '../../../../components/Button/Button.tsx';
import Notice from '../../../../components/Notice/Notice.tsx';
import ReadStatus from '../../../../components/ReadStatus/ReadStatus.tsx';
import LoadingPlaceholder from '../../../../components/LoadingPlaceholder/LoadingPlaceholder.tsx';
import BrandMark from '../../../../components/BrandMark/BrandMark.tsx';
import type { Resource } from '../../../../hooks/useResource.ts';
import type { Horse } from '../../model/horse.ts';
import { display, nameFor, rowsFor } from '../horsePresentation.ts';
import HorseClassification from '../HorseClassification/HorseClassification.tsx';
import ui from '../../../../styles/primitives.module.css';
import styles from './HorseDetails.module.css';

type Props = {
  hasSelection: boolean;
  details: Resource<Horse>;
  headingRef?: Ref<HTMLHeadingElement>;
  onEdit: (horse: Horse) => void;
  canEdit?: boolean;
  onClose?: () => void;
};

export default function HorseDetails({
  hasSelection,
  details,
  headingRef,
  onEdit,
  canEdit = true,
  onClose,
}: Props) {
  const horse = details.data;
  return (
    <Panel
      className={clsx(styles.detailsPanel, onClose && styles.dialogPanel)}
      aria-label="Animal details"
      aria-busy={details.loading}
    >
      {hasSelection ? (
        <>
          <PanelHeader className={styles.detailHeading}>
            <div>
              <span className={clsx(ui.eyebrow, styles.eyebrow)}>ANIMAL DETAILS</span>
              <Heading
                id={onClose ? 'animal-details-title' : undefined}
                ref={headingRef}
                tabIndex={-1}
              >
                {horse ? nameFor(horse) : 'Animal details'}
              </Heading>
              {horse && <HorseClassification weight={horse.weight} />}
            </div>
            <div className={styles.actions}>
              {horse && (
                <Button
                  disabled={!canEdit || details.loading || Boolean(details.error)}
                  onClick={() => onEdit(horse)}
                  aria-haspopup="dialog"
                >
                  Edit animal
                </Button>
              )}
              {onClose && (
                <Button onClick={onClose} aria-label="Close animal details">
                  Close <span aria-hidden="true">×</span>
                </Button>
              )}
            </div>
          </PanelHeader>
          <ReadStatus resource={details} label="animal details" />
          {details.loading && !horse && <LoadingPlaceholder variant="details" />}
          {horse && (
            <>
              {horse.incomplete && (
                <Notice tone="warning">
                  Some values were missing or unrecognised. Unknown values are shown as a dash.
                </Notice>
              )}
              <dl className={styles.detailGrid}>
                {rowsFor(horse)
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
          <Heading>Choose an animal.</Heading>
          <p>Select a name in your register to see the full record, or add someone new.</p>
        </div>
      )}
    </Panel>
  );
}
