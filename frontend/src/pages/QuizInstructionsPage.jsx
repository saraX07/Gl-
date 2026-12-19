import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  MinusCircle,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { useAuth } from "../AuthContext";
import {
  ErrorMessage,
  LoadingSpinner,
  StudentLayout,
} from "../components/student";
import {
  getStudentQuizDetail,
  shouldUseStudentMocks,
  startQuizAttempt,
} from "../services/studentApi";

const DEFAULT_INSTRUCTIONS = [
  "Le chronomètre démarre immédiatement après avoir cliqué sur « Démarrer le quiz ».",
  "Le temps restant est synchronisé avec l'échéance fixée par le serveur.",
  "Vos réponses sont enregistrées automatiquement au fur et à mesure.",
  "En cas d'actualisation de la page, vous retrouverez vos réponses enregistrées.",
  "Le quiz sera soumis automatiquement lorsque le délai sera écoulé.",
  "Les bonnes réponses ne sont visibles qu'après confirmation de la soumission par le serveur.",
];

export default function QuizInstructionsPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  const useMock = shouldUseStudentMocks(isDemo);

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getStudentQuizDetail(quizId, { useMock });
      setQuiz(data);
    } catch (err) {
      setError(
        err.message || "Impossible de charger les instructions de ce quiz."
      );
    } finally {
      setLoading(false);
    }
  }, [quizId, useMock]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  async function handleStartQuiz() {
    if (!quiz || starting) return;
    setStarting(true);
    setError("");
    try {
      const attempt = await startQuizAttempt(quiz.id, { useMock });
      navigate(`/student/attempts/${attempt.attempt_id}`, {
        state: { initialAttempt: attempt },
      });
    } catch (err) {
      setError(err.message || "Impossible de démarrer la tentative.");
      setStarting(false);
    }
  }

  const instructions =
    Array.isArray(quiz?.instructions) && quiz.instructions.length > 0
      ? quiz.instructions
      : DEFAULT_INSTRUCTIONS;
  const questionCount = quiz?.drawn_questions_count ?? quiz?.question_count ?? 0;
  const wrongPenalty = Number(quiz?.points_wrong ?? 0);
  const unansweredPoints = Number(quiz?.points_unanswered ?? 0);
  const isUpcoming = quiz?.availability_status === "UPCOMING";

  return (
    <StudentLayout
      title="Instructions du quiz"
      subtitle="Prenez connaissance des règles et du barème avant de commencer"
      actions={
        <Link to="/student/quizzes" className="btn btn-outline btn-sm">
          <ArrowLeft size={14} aria-hidden="true" />
          Retour aux quiz
        </Link>
      }
    >
      <ErrorMessage
        title="Action impossible"
        message={error}
        onRetry={!quiz ? loadQuiz : undefined}
      />

      {loading ? (
        <div className="panel-card">
          <LoadingSpinner label="Chargement des consignes du quiz..." />
        </div>
      ) : (
        quiz && (
          <div className="qa-instructions-card">
            <section className="qa-instructions-hero">
              <span className="qa-status-badge available">
                {isUpcoming ? "À venir" : "Prêt à démarrer"}
              </span>
              <h2>{quiz.title}</h2>
              {quiz.description && <p>{quiz.description}</p>}
              {quiz.teacher_name && (
                <div
                  className="qa-quiz-meta-item"
                  style={{ marginTop: "0.9rem" }}
                >
                  <User size={15} aria-hidden="true" />
                  <span>Enseignant : {quiz.teacher_name}</span>
                </div>
              )}
            </section>

            <section className="qa-instructions-metrics" aria-label="Paramètres du quiz">
              <div className="qa-metric-tile">
                <span className="qa-metric-tile-label">
                  <Clock size={14} aria-hidden="true" />
                  Durée
                </span>
                <strong>{quiz.duration_minutes} min</strong>
              </div>

              <div className="qa-metric-tile">
                <span className="qa-metric-tile-label">
                  <HelpCircle size={14} aria-hidden="true" />
                  Questions
                </span>
                <strong>{questionCount}</strong>
              </div>

              <div className="qa-metric-tile positive">
                <span className="qa-metric-tile-label">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Bonne réponse
                </span>
                <strong>+{quiz.points_correct} pt</strong>
              </div>

              <div className="qa-metric-tile negative">
                <span className="qa-metric-tile-label">
                  <XCircle size={14} aria-hidden="true" />
                  Mauvaise réponse
                </span>
                <strong>
                  {wrongPenalty > 0 ? `-${wrongPenalty} pt` : "0 pt"}
                </strong>
              </div>

              <div className="qa-metric-tile">
                <span className="qa-metric-tile-label">
                  <MinusCircle size={14} aria-hidden="true" />
                  Sans réponse
                </span>
                <strong>{unansweredPoints} pt</strong>
              </div>
            </section>

            <section className="panel-card">
              <div className="qa-panel-title-group">
                <ShieldCheck size={18} aria-hidden="true" />
                <h2>Consignes importantes</h2>
              </div>

              <ul className="qa-rules-list">
                {instructions.map((rule, idx) => (
                  <li key={idx}>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel-card qa-instructions-cta">
              <div>
                <strong>Prêt(e) à commencer ?</strong>
                <p className="muted-text">
                  En démarrant, le chronomètre serveur sera activé immédiatement.
                </p>
              </div>

              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <Link to="/student/quizzes" className="btn btn-outline">
                  Annuler
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleStartQuiz}
                  disabled={starting || isUpcoming}
                >
                  {starting ? (
                    "Démarrage..."
                  ) : (
                    <>
                      <span>
                        {quiz.active_attempt_id
                          ? "Reprendre la tentative"
                          : "Démarrer le quiz"}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        )
      )}
    </StudentLayout>
  );
}
