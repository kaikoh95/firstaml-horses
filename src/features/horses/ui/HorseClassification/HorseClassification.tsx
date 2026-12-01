import clsx from 'clsx';
import styles from './HorseClassification.module.css';
import { classification } from '../../model/horse.ts';

export default function HorseClassification({ weight }: { weight: number | null }) {
  const label = classification(weight);
  return (
    <span className={clsx(styles.badge, styles[label?.toLowerCase() || 'unknown'])}>
      {label || '-'}
    </span>
  );
}
