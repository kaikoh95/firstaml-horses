import { classification } from '../domain.ts';

export default function HorseClassification({ weight }: { weight: number | null }) {
  const label = classification(weight);
  return <span className={`badge ${label?.toLowerCase() || 'unknown'}`}>{label || '-'}</span>;
}
