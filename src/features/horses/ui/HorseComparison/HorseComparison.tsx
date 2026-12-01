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
      <div className={ui.panelHeading}>
        <div>
          <span className={ui.eyebrow}>SIDE BY SIDE</span>
          <h2 id="compare-title">Compare animals</h2>
        </div>
        <button onClick={onClose} aria-label="Close comparison">
          Close <span aria-hidden="true">×</span>
        </button>
      </div>
      <div className={styles.comparisonStatus}>
        <ReadStatus resource={left} label="first animal" />
        <ReadStatus resource={right} label="second animal" />
      </div>
      <div className={ui.tableScroll}>
        <table className={styles.comparisonTable}>
          <caption className={ui.srOnly}>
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
    </Dialog>
  );
}
