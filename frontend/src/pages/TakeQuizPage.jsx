import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { startQuizAttempt, submitQuizAttempt } from "../api";
import { BrandCapIcon } from "../components/Illustrations";
import { DEMO_ATTEMPT_START } from "../demoData";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function formatSeconds(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function TakeQuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { user, isDemo } = useAuth();

  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const hasAutoSubmitted = useRef(false);

  useEffect(() => {
    if (!user || isDemo) {
      setAttempt(DEMO_ATTEMPT_START);
      setRemainingSeconds(DEMO_ATTEMPT_START.remaining_seconds);
      setLoading(false);
      return;
    }
    startQuizAttempt(quizId)
      .then((data) => {
        setAttempt(data);
        setRemainingSeconds(data.remaining_seconds);
      })
      .catch((err) => {
        setError(err.message || "Impossible de démarrer ce quiz.");
      })
      .finally(() => setLoading(false));
  }, [quizId]);

  async function handleSubmit() {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setError("");

    if (!user || isDemo) {
      navigate("/student/attempts/1/result", { replace: true });
      return;
    }

    const payload = attempt.questions.map((q) => ({
      question_id: q.id,
      selected_choice_id: answers[q.id] ?? null,
    }));

    try {
      const result = await submitQuizAttempt(attempt.attempt_id, payload);
      navigate(`/student/attempts/${result.attempt_id}/result`, {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Erreur lors de la soumission.");
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (!attempt) return;

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!hasAutoSubmitted.current) {
            hasAutoSubmitted.current = true;
            handleSubmit();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [attempt, answers]);

  if (loading) {
    return (
      <div className="loading-screen">
        <p>Préparation de votre tentative chronométrée...</p>
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="take-quiz-shell">
        <div className="alert alert-error">{error}</div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => navigate("/student")}
        >
          Retour au tableau de bord
        </button>
      </div>
    );
  }

  const questions = attempt.questions;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const isWarning = remainingSeconds > 0 && remainingSeconds <= 60;
  const progressPercent = Math.round(
    (answeredCount / Math.max(1, questions.length)) * 100
  );

  return (
    <div className="take-quiz-shell">
      <header className="take-quiz-header">
        <div className="take-quiz-brand">
          <Link to="/student" className="btn btn-outline btn-sm">
            ← Retour
          </Link>
          <span className="brand-badge-icon">
            <BrandCapIcon />
          </span>
          <div>
            <strong>{attempt.quiz_title}</strong>
            <div className="muted-text">
              Question {currentIndex + 1} sur {questions.length}
            </div>
          </div>
        </div>

        <div className={`timer-pill ${isWarning ? "warning" : ""}`}>
          ⏱️ {formatSeconds(remainingSeconds)}
        </div>
      </header>

      {isWarning && (
        <div className="alert alert-error">
          <strong>Il reste moins d&apos;une minute.</strong> Vos réponses seront
          soumises automatiquement à la fin du temps imparti.
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="progress-section">
        <div className="progress-labels">
          <span>Progression</span>
          <span>
            {answeredCount} réponse(s) sur {questions.length}
          </span>
        </div>
        <div className="preview-bar">
          <div
            className="preview-bar-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <section className="panel-card question-stage">
        <div className="question-stage-meta">
          <span className="purple-text" style={{ fontWeight: 600 }}>
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span className="muted-text">Une seule réponse possible</span>
        </div>

        <h2 className="question-stage-prompt">🧠 {currentQuestion.prompt}</h2>

        <div className="choices-stage">
          {currentQuestion.choices.map((choice, idx) => {
            const isSelected = answers[currentQuestion.id] === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                className={`choice-stage-btn ${isSelected ? "selected" : ""}`}
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: choice.id,
                  }))
                }
              >
                <span className="choice-circle">{LETTERS[idx] || idx + 1}</span>
                <span>{choice.label}</span>
              </button>
            );
          })}
        </div>

        <div className="stage-nav-buttons">
          <button
            type="button"
            className="btn btn-outline"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          >
            &lt; Question précédente
          </button>

          <button
            type="button"
            className="btn btn-primary"
            disabled={currentIndex === questions.length - 1}
            onClick={() =>
              setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
            }
          >
            Question suivante &gt;
          </button>
        </div>
      </section>

      <section className="panel-card palette-section">
        <div className="muted-text" style={{ marginBottom: "0.75rem" }}>
          Aller à une question
        </div>
        <div className="palette-grid">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = answers[q.id] !== undefined;
            return (
              <button
                key={q.id}
                type="button"
                className={`palette-btn ${isCurrent ? "current" : ""} ${
                  !isCurrent && isAnswered ? "answered" : ""
                }`}
                onClick={() => setCurrentIndex(idx)}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </section>

      <footer className="take-quiz-footer">
        <p className="muted-text">
          Le temps et la correction sont gérés par le serveur. Les bonnes
          réponses ne sont jamais affichées pendant le quiz.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          disabled={submitting}
          onClick={handleSubmit}
        >
          {submitting ? "Correction en cours..." : "✓ Terminer le quiz"}
        </button>
      </footer>
    </div>
  );
}
