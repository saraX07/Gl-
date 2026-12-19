export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className={`modal-icon-badge ${danger ? "danger" : "violet"}`}>
          {danger ? "🗑️" : "✨"}
        </div>
        <h2 id="confirm-dialog-title" style={{ marginBottom: "0.45rem" }}>
          {title}
        </h2>
        <p className="subtitle" style={{ marginBottom: "1.4rem" }}>
          {message}
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Traitement..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
