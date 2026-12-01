import DataTable from '../../../../components/DataTable/DataTable.tsx';
import { PanelHeader } from '../../../../components/Panel/Panel.tsx';
import Heading from '../../../../components/Heading/Heading.tsx';
import Button from '../../../../components/Button/Button.tsx';
import ui from '../../../../styles/primitives.module.css';
import styles from './HorseComparison.module.css';
import type { HorseApi } from '../../api/horseApi.ts';
import { display } from '../horsePresentation.ts';
import { nameFor, rowsFor } from '../horsePresentation.ts';
import { useResource } from '../../../../hooks/useResource.ts';
import ReadStatus from '../../../../components/ReadStatus/ReadStatus.tsx';
import Dialog from '../../../../components/Dialog/Dialog.tsx';

export default function HorseComparison({
  ids,
  horseApi,
  onClose,
}: {
  ids: [string, string];
  horseApi: HorseApi;
  onClose: () => void;
}) {
  const left = useResource(ids[0], (signal) => horseApi.get(ids[0], signal));
  const right = useResource(ids[1], (signal) => horseApi.get(ids[1], signal));
  const rows = new Map<string, [unknown, unknown]>();
  for (const [index, horse] of [left.data, right.data].entries())
    if (horse)
      for (const [label, value] of rowsFor(horse)) {
        const row = rows.get(label) || [null, null];
        row[index] = value;
        rows.set(label, row);
      }
  return (
    <Dialog labelledBy="compare-title" className={styles.comparison} onDismiss={onClose}>
      <PanelHeader>
        <div>
          <span className={ui.eyebrow}>SIDE BY SIDE</span>
          <Heading id="compare-title">Compare animals</Heading>
        </div>
        <Button onClick={onClose} aria-label="Close comparison">
          Close <span aria-hidden="true">×</span>
        </Button>
      </PanelHeader>
      <div className={styles.comparisonStatus}>
        <ReadStatus resource={left} label="first animal" />
        <ReadStatus resource={right} label="second animal" />
      </div>
      <DataTable
        className={styles.comparisonTable}
        caption="Animal details side by side. Unknown fields are shown as a dash."
      >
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
      </DataTable>
    </Dialog>
  );
}
