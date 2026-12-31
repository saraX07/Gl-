import { Loader2 } from "lucide-react";

export default function LoadingSpinner({
  label = "Chargement en cours...",
  compact = false,
}) {
  return (
    <div
      className={`qa-loading-state ${compact ? "compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <Loader2
        className="qa-spin"
        size={compact ? 18 : 28}
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}
