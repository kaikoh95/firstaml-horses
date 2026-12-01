import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './Button.module.css';

type Props = ComponentProps<'button'> & { variant?: 'primary' | 'secondary' };

export default function Button({
  className,
  variant = 'secondary',
  type = 'button',
  ...props
}: Props) {
  return (
    <button
      {...props}
      type={type}
      className={clsx(styles.button, variant === 'primary' && styles.primary, className)}
    />
  );
}
