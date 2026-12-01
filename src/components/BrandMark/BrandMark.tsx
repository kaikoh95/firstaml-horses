export default function BrandMark() {
  return (
    <svg
      className={styles.mark}
      width="26"
      height="28"
      viewBox="0 0 32 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m10 31 2-11-6-3 4-9 5-2 1-5 6 6 4 6-4 5-5-1-2 14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="11" r="1" fill="currentColor" />
      <path d="m7 17-3 10 6 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
import styles from './BrandMark.module.css';
