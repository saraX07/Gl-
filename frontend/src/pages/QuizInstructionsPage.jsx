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
import {
  ErrorMessage,
  LoadingSpinner,
  StudentLayout,
} from "../components/student";
import { getStudentQuizDetail, startQuizAttempt } from "../services/studentApi";

export default function QuizInstructionsPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getStudentQuizDetail(quizId);
      setQuiz(data);
    } catch (err) {
      setError(
        err.message || "Impossible de charger les instructions de ce quiz."
      );
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  async function handleStartQuiz() {
    if (!quiz || starting) return;
    setStarting(true);
    setError("");
    try {
      const attempt = await startQuizAttempt(quiz.id);
      navigate(`/student/attempts/${attempt.attempt_id}`);
    } catch (err) {
      setError(err.message || "Impossible de démarrer la tentative.");
      setStarting(false);
    }
  }

  const instructions = Array.isArray(quiz?.instructions)
    ? quiz.instructions
    : [];
  const questionCount = quiz?.drawn_questions_count ?? 0;
  const wrongPenaltyAbs = Math.abs(Number(quiz?.points_wrong ?? 0));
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
                {quiz.availability_status === "IN_PROGRESS"
                  ? "Tentative en cours"
                  : isUpcoming
                    ? "À venir"
                    : "Prêt à démarrer"}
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

            <section
              className="qa-instructions-metrics"
              aria-label="Paramètres du quiz"
            >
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
                  {wrongPenaltyAbs > 0 ? `-${wrongPenaltyAbs} pt` : "0 pt"}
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

            {instructions.length > 0 && (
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
            )}

            <section className="panel-card qa-instructions-cta">
              <div>
                <strong>Prêt(e) à commencer ?</strong>
                <p className="muted-text">
                  En démarrant, le chronomètre serveur sera activé
                  immédiatement.
                </p>
              </div>

              <div
                style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
              >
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
