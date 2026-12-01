import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Notice.module.css';

type Props = ComponentProps<'div'> & { tone: 'error' | 'warning' | 'success' };

export default function Notice({ className, tone, role, ...props }: Props) {
  return (
    <div
      {...props}
      role={role ?? (tone === 'error' ? 'alert' : 'status')}
      className={clsx(styles.notice, styles[tone], className)}
    />
  );
}
