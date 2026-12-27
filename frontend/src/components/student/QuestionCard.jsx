const LETTERS = ["A", "B", "C", "D", "E", "F"];

const DIFFICULTY_LABELS = {
  EASY: { label: "Facile", className: "easy" },
  MEDIUM: { label: "Moyen", className: "medium" },
  HARD: { label: "Difficile", className: "hard" },
};

export default function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  selectedChoiceId,
  onSelectChoice,
  disabled = false,
  saveState = null,
}) {
  if (!question) return null;

  const diffMeta =
    DIFFICULTY_LABELS[question.difficulty] || DIFFICULTY_LABELS.MEDIUM;
  const radioGroupName = `quiz-question-${question.id}`;

  return (
    <section
      className="panel-card qa-question-card"
      aria-labelledby={`question-title-${question.id}`}
    >
      <div className="qa-question-meta">
        <div className="qa-question-meta-left">
          <span className="qa-question-counter">
            Question {questionNumber} sur {totalQuestions}
          </span>
          <span className={`qa-diff-badge ${diffMeta.className}`}>
            {diffMeta.label}
          </span>
        </div>

        <span className="qa-save-indicator">
          {saveState === "saving" && "Enregistrement..."}
          {saveState === "saved" && "Réponse sauvegardée"}
          {saveState === "error" && "Erreur de sauvegarde"}
          {!saveState && "Une seule réponse possible"}
        </span>
      </div>

      <h2 id={`question-title-${question.id}`} className="qa-question-prompt">
        {question.prompt}
      </h2>

      <fieldset className="qa-choices-fieldset" disabled={disabled}>
        <legend className="qa-sr-only">
          Propositions pour la question {questionNumber}
        </legend>

        <div className="qa-choices-grid">
          {question.choices.map((choice, idx) => {
            const isSelected =
              selectedChoiceId !== undefined &&
              selectedChoiceId !== null &&
              String(selectedChoiceId) === String(choice.id);
            const inputId = `q-${question.id}-choice-${choice.id}`;
            return (
              <label
                key={choice.id}
                htmlFor={inputId}
                className={`qa-choice-option ${isSelected ? "selected" : ""} ${
                  disabled ? "disabled" : ""
                }`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name={radioGroupName}
                  value={choice.id}
                  checked={isSelected}
                  onChange={() => onSelectChoice(question.id, choice.id)}
                  className="qa-choice-radio"
                />
                <span className="qa-choice-letter" aria-hidden="true">
                  {LETTERS[idx] || idx + 1}
                </span>
                <span className="qa-choice-label">{choice.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
