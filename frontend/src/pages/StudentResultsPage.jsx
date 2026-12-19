import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, ArrowRight, Trophy } from "lucide-react";
import { useAuth } from "../AuthContext";
import {
  ErrorMessage,
  LoadingSpinner,
  StudentLayout,
} from "../components/student";
import {
  getStudentAttempts,
  shouldUseStudentMocks,
} from "../services/studentApi";

function formatDate(dateString) {
  if (!dateString) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(dateString));
  } catch {
    return "—";
  }
}

export default function StudentResultsPage() {
  const { isDemo } = useAuth();
  const useMock = shouldUseStudentMocks(isDemo);

  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttempts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getStudentAttempts({ useMock });
      setAttempts(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Impossible de charger vos résultats.");
    } finally {
      setLoading(false);
    }
  }, [useMock]);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  return (
    <StudentLayout
      title="Mes résultats"
      subtitle="Historique de vos tentatives soumises et corrigées par le serveur"
    >
      <ErrorMessage
        title="Chargement impossible"
        message={error}
        onRetry={loadAttempts}
      />

      {loading ? (
        <div className="panel-card">
          <LoadingSpinner label="Chargement de votre historique..." />
        </div>
      ) : attempts.length === 0 ? (
        <div className="empty-state-card">
          <Award
            size={36}
            style={{ color: "var(--violet)", marginBottom: "0.75rem" }}
            aria-hidden="true"
          />
          <h2>Aucun résultat enregistré</h2>
          <p>Passez votre premier quiz pour consulter vos résultats ici.</p>
          <div style={{ marginTop: "1.25rem" }}>
            <Link to="/student/quizzes" className="btn btn-primary">
              Voir les quiz disponibles
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <section className="panel-card">
          <div className="panel-header">
            <h2>Historique des évaluations</h2>
            <span className="muted-text">{attempts.length} tentative(s)</span>
          </div>

          <div className="quiz-list">
            {attempts.map((attempt) => {
              const pct =
                attempt.percentage !== undefined
                  ? attempt.percentage
                  : attempt.max_score > 0
                  ? Math.round((attempt.score / attempt.max_score) * 100)
                  : 0;
              return (
                <div key={attempt.attempt_id} className="quiz-row">
                  <div>
                    <div className="quiz-row-title">{attempt.quiz_title}</div>
                    <div className="quiz-row-meta">
                      Score : <strong>{attempt.score} / {attempt.max_score}</strong> ({pct}%)
                      {attempt.rank
                        ? ` · ${attempt.rank}e sur ${attempt.total_participants}`
                        : ""}
                      {attempt.submitted_at
                        ? ` · ${formatDate(attempt.submitted_at)}`
                        : ""}
                    </div>
                  </div>
                  <div className="quiz-row-actions">
                    <Link
                      to={`/student/attempts/${attempt.attempt_id}/result`}
                      className="btn btn-outline btn-sm"
                    >
                      Correction détaillée
                    </Link>
                    <Link
                      to={`/student/leaderboard?quizId=${attempt.quiz_id}`}
                      className="btn btn-primary btn-sm"
                    >
                      <Trophy size={14} aria-hidden="true" />
                      Classement
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </StudentLayout>
  );
}
