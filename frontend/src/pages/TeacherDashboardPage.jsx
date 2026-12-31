import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { deleteQuiz, getTeacherQuizzes, togglePublishQuiz } from "../api";
import Sidebar from "../components/Sidebar";
import { DEMO_QUIZZES } from "../demoData";

export default function TeacherDashboardPage() {
  const { user, isDemo } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function loadQuizzes() {
    setError("");
    if (!user || isDemo) {
      setQuizzes(DEMO_QUIZZES);
      setLoading(false);
      return;
    }
    try {
      const data = await getTeacherQuizzes();
      setQuizzes(data);
    } catch (err) {
      setError(err.message || "Impossible de charger vos quiz.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuizzes();
  }, []);

  async function handleTogglePublish(quiz) {
    setBusyId(quiz.id);
    setError("");
    try {
      const updated = await togglePublishQuiz(quiz.id, !quiz.is_published);
      setQuizzes((prev) =>
        prev.map((q) => (q.id === updated.id ? updated : q))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!quizToDelete) return;
    setBusyId(quizToDelete.id);
    setError("");
    try {
      await deleteQuiz(quizToDelete.id);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizToDelete.id));
      setQuizToDelete(null);
    } catch (err) {
      setError(err.message || "Suppression impossible.");
    } finally {
      setBusyId(null);
    }
  }

  const totalParticipants = quizzes.reduce(
    (sum, q) => sum + q.participants_count,
    0
  );
  const publishedCount = quizzes.filter((q) => q.is_published).length;

  return (
    <div className="dashboard-layout">
      <Sidebar defaultRole="TEACHER" />

      <main className="dashboard-main">
        <section className="welcome-banner">
          <div>
            <h1>Bonjour, {user?.full_name || "Dr Karim Haddad"} ! 👋</h1>
            <p>
              Gérez vos quiz, vos QCM et suivez les performances de vos
              étudiants.
            </p>
          </div>
          <Link to="/teacher/quizzes/new" className="btn btn-primary">
            + Créer un quiz 🎯
          </Link>
        </section>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-icon violet">🎯</span>
            <div>
              <div className="stat-value">{quizzes.length}</div>
              <div className="stat-label">Quiz créés</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon pink">🔥</span>
            <div>
              <div className="stat-value">{totalParticipants}</div>
              <div className="stat-label">Participations soumises</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon amber">⭐</span>
            <div>
              <div className="stat-value">{publishedCount}</div>
              <div className="stat-label">Quiz publiés</div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="empty-state-card">
            <p>Chargement de vos quiz...</p>
          </div>
        ) : quizzes.length === 0 ? (
          <section className="empty-state-card">
            <h2>Vous n&apos;avez pas encore créé de quiz</h2>
            <p>
              Créez votre premier quiz pour le proposer à vos étudiants :
              questions, durée et barème se configurent en un seul formulaire.
            </p>
            <Link
              to="/teacher/quizzes/new"
              className="btn btn-primary"
              style={{ marginTop: "1.25rem" }}
            >
              + Créer mon premier quiz
            </Link>
          </section>
        ) : (
          <section className="panel-card">
            <div className="panel-header">
              <h2>Mes quiz</h2>
              <span className="muted-text">{quizzes.length} au total</span>
            </div>

            <div className="quiz-list">
              {quizzes.map((quiz) => (
                <div key={quiz.id} className="quiz-row">
                  <div className="quiz-row-info">
                    <div className="quiz-row-title">{quiz.title}</div>
                    <div className="quiz-row-meta">
                      {quiz.bank_count} questions · {quiz.duration_minutes} min
                      · {quiz.participants_count} participant(s)
                    </div>
                  </div>

                  <div className="quiz-row-actions">
                    <span
                      className={`status-pill ${
                        quiz.is_published ? "published" : "draft"
                      }`}
                    >
                      {quiz.is_published ? "Publié" : "Brouillon"}
                    </span>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={busyId === quiz.id}
                      onClick={() => handleTogglePublish(quiz)}
                    >
                      {quiz.is_published ? "Dépublier" : "Publier"}
                    </button>

                    <Link
                      to={`/quizzes/${quiz.id}/leaderboard`}
                      className="btn btn-outline btn-sm"
                    >
                      Classement
                    </Link>

                    <Link
                      to={`/teacher/quizzes/${quiz.id}/edit`}
                      className="btn btn-outline btn-sm"
                    >
                      Modifier
                    </Link>

                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      disabled={busyId === quiz.id}
                      onClick={() => setQuizToDelete(quiz)}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {quizToDelete && (
          <div className="modal-backdrop">
            <div className="modal-card">
              <h2>Supprimer ce quiz ?</h2>
              <p className="subtitle" style={{ marginBottom: "1.25rem" }}>
                Le quiz « {quizToDelete.title} » et les résultats de ses
                participants seront définitivement supprimés. Cette action est
                irréversible.
              </p>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setQuizToDelete(null)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busyId === quizToDelete.id}
                  onClick={handleConfirmDelete}
                >
                  Supprimer définitivement
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
