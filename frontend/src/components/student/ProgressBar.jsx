export default function ProgressBar({
  value = 0,
  max = 100,
  label,
  sublabel,
  showPercentage = true,
  tone = "brand",
}) {
  const safeMax = Math.max(1, Number(max) || 1);
  const clamped = Math.min(safeMax, Math.max(0, Number(value) || 0));
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className="qa-progress-wrapper">
      {(label || sublabel || showPercentage) && (
        <div className="qa-progress-labels">
          <span className="qa-progress-title">{label}</span>
          <span className="qa-progress-meta">
            {sublabel}
            {sublabel && showPercentage ? " · " : ""}
            {showPercentage ? `${percent}%` : ""}
          </span>
        </div>
      )}
      <div
        className="qa-progress-track"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`qa-progress-fill ${tone}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
