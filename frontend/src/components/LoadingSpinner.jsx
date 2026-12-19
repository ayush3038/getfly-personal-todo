export default function LoadingSpinner({ label = "Loading...", size = "md" }) {
  return (
    <div className={`loading-state loading-${size}`} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {label && <span className="loading-label">{label}</span>}
    </div>
  );
}
