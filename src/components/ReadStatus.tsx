import type { Resource } from '../hooks/useResource.ts';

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
        <p className="loading" role="status">
          <span className="spinner" aria-hidden="true" />
          {resource.slow
            ? 'This is taking longer than usual. You can keep waiting.'
            : `Loading ${label}…`}
        </p>
      )}
      {resource.error && (
        <div className="notice error" role="alert">
          <p>{resource.error}</p>
          {Boolean(resource.data) && <p>Showing the last available information.</p>}
          <button onClick={resource.reload} disabled={disabled}>
            Retry {label}
          </button>
        </div>
      )}
    </>
  );
}
