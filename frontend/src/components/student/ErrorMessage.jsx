import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorMessage({
  title = "Une erreur est survenue",
  message,
  onRetry,
  actionLabel = "Réessayer",
}) {
  if (!message) return null;

  return (
    <div className="qa-error-box" role="alert">
      <div className="qa-error-content">
        <AlertCircle className="qa-error-icon" size={20} aria-hidden="true" />
        <div>
          <strong>{title}</strong>
          <p>{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onRetry}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
