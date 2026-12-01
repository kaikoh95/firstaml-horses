import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Panel.module.css';

export default function Panel({ className, ...props }: ComponentProps<'section'>) {
  return <section {...props} className={clsx(styles.panel, className)} />;
}

export function PanelHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={clsx(styles.panelHeading, className)} />;
}
