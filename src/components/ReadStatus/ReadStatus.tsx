import Notice from '../Notice/Notice.tsx';
import Button from '../Button/Button.tsx';
import styles from './ReadStatus.module.css';
import type { Resource } from '../../hooks/useResource.ts';

export default function ReadStatus({
  resource,
  label,
  disabled = false,
}: {
  resource: Resource<unknown>;
  label: string;
  disabled?: boolean;
}) {
  return (
    <>
      {resource.loading && (
        <p className={styles.loading} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          {resource.slow
            ? 'This is taking longer than usual. You can keep waiting.'
            : `Loading ${label}…`}
        </p>
      )}
      {resource.error && (
        <Notice role="alert" tone="error">
          <p>{resource.error}</p>
          {Boolean(resource.data) && <p>Showing the last available information.</p>}
          <Button onClick={resource.reload} disabled={disabled}>
            Retry {label}
          </Button>
        </Notice>
      )}
    </>
  );
}
