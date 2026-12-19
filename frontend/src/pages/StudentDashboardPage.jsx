import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { getAvailableQuizzes, getMyAttempts } from "../api";
import Sidebar from "../components/Sidebar";
import { DEMO_ATTEMPTS_LIST, DEMO_QUIZZES } from "../demoData";

export default function StudentDashboardPage() {
  const { user, isDemo } = useAuth();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || isDemo) {
      setQuizzes(DEMO_QUIZZES.filter((q) => q.is_published));
      setAttempts(DEMO_ATTEMPTS_LIST);
      setLoading(false);
      return;
    }
    Promise.all([getAvailableQuizzes(), getMyAttempts()])
      .then(([quizList, attemptList]) => {
        setQuizzes(quizList);
        setAttempts(attemptList);
      })
      .catch((err) => {
        setError(err.message || "Impossible de charger votre espace.");
      })
      .finally(() => setLoading(false));
  }, []);

  const bestAttempt = attempts.reduce(
    (best, cur) => (!best || cur.score > best.score ? cur : best),
    null
  );

  return (
    <div className="dashboard-layout">
      <Sidebar defaultRole="STUDENT" />

      <main className="dashboard-main">
        <section className="welcome-banner">
          <div>
            <h1>Bonjour, {user?.full_name || "Sara Benali"} ! 👋</h1>
            <p>
              Prêt(e) à relever un nouveau défi ? Vous avez {quizzes.length}{" "}
              quiz disponible(s). 🔥
            </p>
          </div>
          <Link to="/student/results" className="btn btn-outline">
            ⭐ Voir mes résultats
          </Link>
        </section>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-icon violet">🎯</span>
            <div>
              <div className="stat-value">{quizzes.length}</div>
              <div className="stat-label">Quiz disponibles</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon pink">🧠</span>
            <div>
              <div className="stat-value">{attempts.length}</div>
              <div className="stat-label">Quiz passés</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon amber">⭐</span>
            <div>
              <div className="stat-value">
                {bestAttempt
                  ? `${bestAttempt.score} / ${bestAttempt.max_score}`
                  : "—"}
              </div>
              <div className="stat-label">Meilleur score</div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="empty-state-card">Chargement de vos quiz...</div>
        ) : (
          <div className="student-grid">
            <section className="panel-card">
              <div className="panel-header">
                <h2>🎯 Quiz disponibles</h2>
                <span className="muted-text">{quizzes.length} à passer</span>
              </div>

              {quizzes.length === 0 ? (
                <p className="muted-text">
                  Aucun quiz publié pour le moment.
                </p>
              ) : (
                <div className="quiz-cards-grid">
                  {quizzes.map((quiz) => (
                    <div key={quiz.id} className="quiz-card">
                      <div className="quiz-card-top">
                        <span className="quiz-badge">
                          +{quiz.points_correct} / -{quiz.points_wrong}
                        </span>
                      </div>
                      <h3>{quiz.title}</h3>
                      {quiz.description && (
                        <p className="quiz-card-desc">{quiz.description}</p>
                      )}
                      <div className="quiz-card-meta">
                        🧠 {quiz.drawn_questions_count} questions · ⏱️{" "}
                        {quiz.duration_minutes} min
                      </div>
                      <div className="quiz-card-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-full"
                          onClick={() =>
                            navigate(`/student/quizzes/${quiz.id}/take`)
                          }
                        >
                          Commencer 🚀
                        </button>
                        <Link
                          to={`/quizzes/${quiz.id}/leaderboard`}
                          className="btn btn-outline btn-sm btn-full"
                        >
                          🏆 Classement
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="panel-card">
              <div className="panel-header">
                <h2>📊 Derniers résultats</h2>
                <Link to="/student/results" className="purple-link">
                  Tout voir
                </Link>
              </div>

              {attempts.length === 0 ? (
                <p className="muted-text">
                  Vous n&apos;avez pas encore soumis de quiz.
                </p>
              ) : (
                <div className="recent-results-list">
                  {attempts.slice(0, 5).map((a) => (
                    <Link
                      key={a.attempt_id}
                      to={`/student/attempts/${a.attempt_id}/result`}
                      className="recent-result-row"
                    >
                      <div>
                        <strong>{a.quiz_title}</strong>
                        <div className="muted-text">
                          {a.rank ? `${a.rank}e sur ${a.total_participants}` : ""}
                        </div>
                      </div>
                      <strong className="purple-text">
                        {a.score} / {a.max_score}
                      </strong>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
