import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Heading.module.css';

type Props = ComponentProps<'h2'> & { as?: 'h1' | 'h2' | 'h3' };

export default function Heading({ as: Tag = 'h2', className, ...props }: Props) {
  return <Tag {...props} className={clsx(styles.heading, styles[Tag], className)} />;
}
