import { CheckCircle2, MinusCircle, XCircle, Lightbulb } from "lucide-react";

const DIFF_LABELS = {
  EASY: "Facile",
  MEDIUM: "Moyen",
  HARD: "Difficile",
};

export default function ResultCard({ correction, index }) {
  if (!correction) return null;

  const isBlank =
    correction.selected_choice_id === null ||
    correction.selected_choice_id === undefined ||
    !correction.selected_choice_label;

  const statusKey = correction.is_correct
    ? "correct"
    : isBlank
      ? "blank"
      : "wrong";

  const statusLabel = correction.is_correct
    ? "Bonne réponse"
    : isBlank
      ? "Sans réponse"
      : "Réponse incorrecte";

  const StatusIcon = correction.is_correct
    ? CheckCircle2
    : isBlank
      ? MinusCircle
      : XCircle;

  const pointsText =
    correction.points_awarded > 0
      ? `+${correction.points_awarded} pt`
      : `${correction.points_awarded} pt`;

  return (
    <article className={`qa-result-card ${statusKey}`}>
      <div className="qa-result-card-head">
        <div className="qa-result-card-badges">
          <span className="quiz-badge">
            Question {index + 1} ·{" "}
            {DIFF_LABELS[correction.difficulty] || correction.difficulty}
          </span>
          <span className={`qa-result-status ${statusKey}`}>
            <StatusIcon size={14} aria-hidden="true" />
            {statusLabel}
          </span>
        </div>

        <span className={`qa-points-pill ${statusKey}`}>{pointsText}</span>
      </div>

      <h3 className="qa-result-prompt">{correction.prompt}</h3>

      <div className="correction-answers">
        <div className="correction-box correct">
          <span className="correction-label">
            <CheckCircle2 size={14} aria-hidden="true" /> Bonne réponse attendue
          </span>
          <strong>{correction.correct_choice_label || "—"}</strong>
        </div>

        <div className={`correction-box ${statusKey}`}>
          <span className="correction-label">
            <StatusIcon size={14} aria-hidden="true" /> Votre réponse
          </span>
          <strong>
            {correction.selected_choice_label || "Aucune réponse sélectionnée"}
          </strong>
        </div>
      </div>

      {correction.explanation && (
        <div className="correction-explanation qa-explanation-row">
          <Lightbulb size={16} aria-hidden="true" />
          <div>
            <strong>Explication :</strong> {correction.explanation}
          </div>
        </div>
      )}
    </article>
  );
}
