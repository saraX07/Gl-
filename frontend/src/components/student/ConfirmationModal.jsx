import { useEffect } from "react";
import { X } from "lucide-react";

export default function ConfirmationModal({
  isOpen,
  title,
  description,
  children,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  confirmVariant = "primary",
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !loading) {
        onCancel?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  const confirmClass =
    confirmVariant === "danger" ? "btn btn-danger" : "btn btn-primary";

  return (
    <div
      className="modal-backdrop qa-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qa-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel?.();
      }}
    >
      <div className="modal-card qa-modal-card">
        <div className="qa-modal-header">
          <h2 id="qa-modal-title">{title}</h2>
          <button
            type="button"
            className="qa-icon-btn"
            onClick={onCancel}
            disabled={loading}
            aria-label="Fermer la fenêtre"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {description && <p className="qa-modal-desc">{description}</p>}
        {children && <div className="qa-modal-body">{children}</div>}

        <div className="modal-actions qa-modal-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={confirmClass}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Traitement..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
