export default function QuestionNavigation({
  questions = [],
  currentIndex = 0,
  answers = {},
  onJump,
}) {
  const answeredCount = questions.reduce(
    (count, q) =>
      answers[String(q.id)] !== undefined && answers[String(q.id)] !== null
        ? count + 1
        : count,
    0
  );

  return (
    <section
      className="panel-card qa-question-nav"
      aria-label="Navigation entre les questions"
    >
      <div className="qa-question-nav-header">
        <h3>Navigation des questions</h3>
        <span>
          {answeredCount} / {questions.length} répondue(s)
        </span>
      </div>

      <div className="qa-palette-grid">
        {questions.map((question, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered =
            answers[String(question.id)] !== undefined &&
            answers[String(question.id)] !== null;

          return (
            <button
              key={question.id}
              type="button"
              className={`qa-palette-btn ${isCurrent ? "current" : ""} ${
                !isCurrent && isAnswered ? "answered" : ""
              }`}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Aller à la question ${idx + 1}${
                isAnswered ? " (répondue)" : " (non répondue)"
              }`}
              onClick={() => onJump(idx)}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="qa-palette-legend">
        <span>
          <i className="qa-legend-dot current" aria-hidden="true" />
          Actuelle
        </span>
        <span>
          <i className="qa-legend-dot answered" aria-hidden="true" />
          Répondue
        </span>
        <span>
          <i className="qa-legend-dot pending" aria-hidden="true" />
          En attente
        </span>
      </div>
    </section>
  );
}
