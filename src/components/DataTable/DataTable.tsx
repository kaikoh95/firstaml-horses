import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './DataTable.module.css';

type Props = ComponentProps<'table'> & { caption: string };

export default function DataTable({ caption, className, children, ...props }: Props) {
  return (
    <div
      className={styles.scroll}
      tabIndex={0}
      role="region"
      aria-label={`${caption} Scroll area.`}
    >
      <table {...props} className={clsx(styles.table, className)}>
        <caption className={styles.caption}>{caption}</caption>
        {children}
      </table>
    </div>
  );
}
