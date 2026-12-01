export default function LoadingPlaceholder({ variant }: { variant: 'list' | 'details' }) {
  return (
    <div className={`loading-placeholder ${variant}`} aria-hidden="true">
      {Array.from({ length: variant === 'list' ? 5 : 4 }, (_, index) => (
        <div key={index}>
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
