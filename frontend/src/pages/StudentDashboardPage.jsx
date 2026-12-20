import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  PlayCircle,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useAuth } from "../AuthContext";
import {
  ErrorMessage,
  LoadingSpinner,
  QuizCard,
  StatCard,
  StudentLayout,
} from "../components/student";
import { getStudentDashboard } from "../services/studentApi";

function formatShortDate(dateString) {
  if (!dateString) return "";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
    }).format(new Date(dateString));
  } catch {
    return "";
  }
}

export default function StudentDashboardPage() {
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getStudentDashboard();
      setDashboard(data);
    } catch (err) {
      setError(
        err.message || "Impossible de charger votre tableau de bord étudiant."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const studentName = dashboard?.student_name || user?.full_name || "Étudiant";
  const availableQuizzes = dashboard?.available_quizzes || [];
  const recentAttempts = dashboard?.recent_attempts || [];
  const totalAvailable =
    dashboard?.total_available_quizzes ?? availableQuizzes.length;
  const completedCount = dashboard?.completed_quizzes ?? 0;
  const inProgressCount = dashboard?.in_progress_attempts ?? 0;
  const averageScore =
    dashboard?.average_score !== undefined && dashboard?.average_score !== null
      ? `${Number(dashboard.average_score).toFixed(1)}%`
      : "—";

  return (
    <StudentLayout
      title="Tableau de bord"
      subtitle="Suivez vos quiz, vos performances et votre classement"
    >
      <section className="qa-welcome-banner">
        <div>
          <h2>Bonjour, {studentName}</h2>
          <p>
            Vous avez <strong>{totalAvailable}</strong> quiz publié(s),{" "}
            <strong>{inProgressCount}</strong> en cours et{" "}
            <strong>{completedCount}</strong> évaluation(s) terminée(s).
          </p>
        </div>

        <div className="qa-banner-actions">
          <Link to="/student/quizzes" className="btn btn-primary">
            <BookOpen size={16} aria-hidden="true" />
            Explorer les quiz
          </Link>
          <Link to="/student/leaderboard" className="btn btn-outline">
            <Trophy size={16} aria-hidden="true" />
            Classement
          </Link>
        </div>
      </section>

      <ErrorMessage
        title="Chargement impossible"
        message={error}
        onRetry={loadDashboard}
      />

      {loading ? (
        <div className="panel-card">
          <LoadingSpinner label="Chargement de votre espace étudiant..." />
        </div>
      ) : (
        dashboard && (
          <>
            <div className="qa-stats-grid">
              <StatCard
                icon={<BookOpen size={22} />}
                label="Quiz disponibles"
                value={totalAvailable}
                hint="Quiz publiés accessibles"
                tone="violet"
              />
              <StatCard
                icon={<PlayCircle size={22} />}
                label="Tentatives en cours"
                value={inProgressCount}
                hint="Prêtes à reprendre"
                tone="amber"
              />
              <StatCard
                icon={<CheckCircle2 size={22} />}
                label="Quiz terminés"
                value={completedCount}
                hint="Tentatives soumises"
                tone="pink"
              />
              <StatCard
                icon={<TrendingUp size={22} />}
                label="Score moyen"
                value={averageScore}
                hint="Sur vos évaluations corrigées"
                tone="green"
              />
            </div>

            <div className="qa-dashboard-grid">
              <section className="panel-card">
                <div className="panel-header">
                  <div className="qa-panel-title-group">
                    <Clock size={18} aria-hidden="true" />
                    <h2>Quiz disponibles</h2>
                  </div>
                  <Link to="/student/quizzes" className="purple-link">
                    Tout voir
                  </Link>
                </div>

                {availableQuizzes.length === 0 ? (
                  <div className="qa-empty-inline">
                    <p>Aucun quiz publié pour le moment. Revenez bientôt.</p>
                  </div>
                ) : (
                  <div className="qa-quiz-grid">
                    {availableQuizzes.slice(0, 4).map((quiz) => (
                      <QuizCard key={quiz.id} quiz={quiz} />
                    ))}
                  </div>
                )}
              </section>

              <div>
                <section className="panel-card">
                  <div className="panel-header">
                    <div className="qa-panel-title-group">
                      <Award size={18} aria-hidden="true" />
                      <h2>Tentatives récentes</h2>
                    </div>
                    <Link to="/student/results" className="purple-link">
                      Historique
                    </Link>
                  </div>

                  {recentAttempts.length === 0 ? (
                    <div className="qa-empty-inline">
                      <p>Vous n&apos;avez pas encore soumis de quiz.</p>
                    </div>
                  ) : (
                    <div className="recent-results-list">
                      {recentAttempts.slice(0, 5).map((attempt) => (
                        <Link
                          key={attempt.attempt_id}
                          to={`/student/attempts/${attempt.attempt_id}/result`}
                          className="qa-attempt-row"
                        >
                          <div>
                            <strong>{attempt.quiz_title}</strong>
                            <div className="muted-text">
                              {attempt.rank
                                ? `${attempt.rank}e / ${attempt.total_participants}`
                                : "Corrigé"}
                              {attempt.submitted_at
                                ? ` · ${formatShortDate(attempt.submitted_at)}`
                                : ""}
                            </div>
                          </div>
                          <div className="qa-attempt-score-col">
                            <strong>
                              {attempt.score} / {attempt.max_score}
                            </strong>
                            {attempt.percentage !== undefined && (
                              <span>{attempt.percentage}%</span>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>

                <div className="qa-quick-leaderboard-card">
                  <div>
                    <h3>Accès rapide au classement</h3>
                    <p>Comparez votre progression avec les autres étudiants.</p>
                  </div>
                  <Link
                    to="/student/leaderboard"
                    className="btn btn-primary btn-sm"
                  >
                    <Trophy size={14} aria-hidden="true" />
                    Voir
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </StudentLayout>
  );
}
