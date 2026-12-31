import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import ConfirmDialog from "../components/ConfirmDialog";
import QuizDetailsModal from "../components/QuizDetailsModal";
import Sidebar from "../components/TeacherSidebar";
import {
  ALLOW_DEV_PREVIEW,
  fetchTeacherQuizzes,
  removeTeacherQuiz,
  setQuizPublishStatus,
} from "../services/quizStore";

export default function TeacherOverviewPage() {
  const { user, isDemo } = useAuth();
  const isRealSession = Boolean(user) && !isDemo;
  const isDevPreview = ALLOW_DEV_PREVIEW && Boolean(user) && isDemo;

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [quizToView, setQuizToView] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function loadQuizzes() {
    if (!isRealSession) {
      setQuizzes([]);
      setLoading(false);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await fetchTeacherQuizzes();
      setQuizzes(data);
    } catch (err) {
      setError(
        err.message || "Impossible de charger vos quiz depuis le serveur."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuizzes();
  }, [isRealSession]);

  if (!isRealSession && !isDevPreview) {
    return <Navigate to="/login" replace />;
  }

  async function handleTogglePublish(quiz) {
    setBusyId(quiz.id);
    setError("");
    setFeedback("");
    try {
      const updated = await setQuizPublishStatus(quiz.id, !quiz.is_published);
      setQuizzes((prev) =>
        prev.map((q) => (q.id === updated.id ? { ...q, ...updated } : q))
      );
      setFeedback(
        updated.is_published
          ? `Le quiz « ${updated.title} » est maintenant publié ! 🚀`
          : `Le quiz « ${updated.title} » est repassé en brouillon.`
      );
    } catch (err) {
      setError(err.message || "Impossible de changer le statut.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!quizToDelete) return;
    setBusyId(quizToDelete.id);
    setError("");
    setFeedback("");
    try {
      await removeTeacherQuiz(quizToDelete.id);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizToDelete.id));
      setFeedback(`Quiz « ${quizToDelete.title} » supprimé avec succès.`);
      setQuizToDelete(null);
    } catch (err) {
      setError(err.message || "Suppression impossible.");
    } finally {
      setBusyId(null);
    }
  }

  const totalQuestions = quizzes.reduce(
    (sum, q) => sum + Number(q.bank_count ?? q.questions?.length ?? 0),
    0
  );
  const publishedCount = quizzes.filter((q) => q.is_published).length;
  const totalParticipants = quizzes.reduce(
    (sum, q) => sum + Number(q.participants_count || 0),
    0
  );
  const recentQuizzes = quizzes.slice(0, 4);

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <section className="welcome-banner">
          <div>
            <h1>Bonjour, {user?.full_name || "Enseignant"} ! 👋</h1>
            <p>
              Créez vos quiz, ajoutez vos QCM et suivez vos évaluations sur
              QuizArena.
            </p>
          </div>
          <Link to="/teacher/quizzes/create" className="btn btn-primary">
            + Créer un quiz 🎯
          </Link>
        </section>

        {isDevPreview && (
          <div className="alert alert-info">
            Aperçu UI local actif : aucune donnée fictive n&apos;est chargée.
            Connectez-vous avec un compte enseignant réel pour enregistrer et
            charger vos quiz depuis Supabase.
          </div>
        )}
        {error && (
          <div className="alert alert-error">
            <div>{error}</div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ marginTop: "0.6rem" }}
              onClick={loadQuizzes}
            >
              Réessayer
            </button>
          </div>
        )}
        {feedback && <div className="alert alert-success">{feedback}</div>}

        <div className="stats-grid stats-grid-4">
          <div className="stat-card">
            <span className="stat-icon violet">📚</span>
            <div>
              <div className="stat-value">{quizzes.length}</div>
              <div className="stat-label">Quiz créés</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon pink">❓</span>
            <div>
              <div className="stat-value">{totalQuestions}</div>
              <div className="stat-label">Questions au total</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon green">🚀</span>
            <div>
              <div className="stat-value">{publishedCount}</div>
              <div className="stat-label">Quiz publiés</div>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon amber">🔥</span>
            <div>
              <div className="stat-value">{totalParticipants}</div>
              <div className="stat-label">Participations</div>
            </div>
          </div>
        </div>

        <section
          className="quick-actions-grid quick-actions-grid-4"
          aria-label="Actions rapides"
        >
          <Link
            to="/teacher/quizzes/create"
            className="quick-action-card primary-cta"
          >
            <span className="quick-action-icon">➕</span>
            <div>
              <strong>Nouveau quiz</strong>
              <span className="muted-text">Titre, durée & barème</span>
            </div>
          </Link>
          <Link to="/teacher/questions" className="quick-action-card">
            <span className="quick-action-icon">🧠</span>
            <div>
              <strong>Ajouter des questions</strong>
              <span className="muted-text">QCM & points par question</span>
            </div>
          </Link>
          <Link to="/teacher/import" className="quick-action-card">
            <span className="quick-action-icon">📥</span>
            <div>
              <strong>Importer CSV / JSON</strong>
              <span className="muted-text">Fichiers & Open Trivia DB</span>
            </div>
          </Link>
          <Link to="/teacher/quizzes" className="quick-action-card">
            <span className="quick-action-icon">📚</span>
            <div>
              <strong>Gérer mes quiz</strong>
              <span className="muted-text">Filtrer, modifier & publier</span>
            </div>
          </Link>
        </section>

        {loading ? (
          <div className="empty-state-card">
            <p>Chargement de vos quiz...</p>
          </div>
        ) : !isRealSession ? (
          <section className="empty-state-card">
            <h2>Connectez-vous pour accéder à vos quiz</h2>
            <p>
              Les données de démonstration ont été supprimées de l&apos;espace
              enseignant. Connectez-vous avec un compte enseignant réel pour
              créer et gérer vos quiz dans Supabase.
            </p>
            <Link
              to="/login"
              className="btn btn-primary"
              style={{ marginTop: "1.25rem" }}
            >
              Se connecter →
            </Link>
          </section>
        ) : quizzes.length === 0 ? (
          <section className="empty-state-card">
            <h2>
              Vous n&apos;avez pas encore créé de quiz. Créez votre premier quiz
              !
            </h2>
            <p>
              Créez votre premier quiz pour le proposer à vos étudiants :
              catégorie, durée, barème et questions se configurent facilement.
            </p>
            <Link
              to="/teacher/quizzes/create"
              className="btn btn-primary"
              style={{ marginTop: "1.25rem" }}
            >
              + Créer mon premier quiz
            </Link>
          </section>
        ) : (
          <section className="panel-card">
            <div className="panel-header">
              <div>
                <h2>✨ Quiz récents</h2>
                <span className="muted-text">
                  Affichage de {recentQuizzes.length} sur {quizzes.length} quiz
                </span>
              </div>
              <Link to="/teacher/quizzes" className="purple-link">
                Tout gérer →
              </Link>
            </div>

            <div className="quiz-list">
              {recentQuizzes.map((quiz) => (
                <div key={quiz.id} className="quiz-row">
                  <div className="quiz-row-info">
                    <div className="quiz-row-title-line">
                      <span className="quiz-row-title">{quiz.title}</span>
                      <span className="category-pill">
                        {quiz.category || "Génie logiciel"}
                      </span>
                    </div>
                    <div className="quiz-row-meta">
                      ❓ {quiz.bank_count ?? quiz.questions?.length ?? 0}{" "}
                      questions · ⏱️ {quiz.duration_minutes} min · ⭐{" "}
                      {quiz.total_points ??
                        (quiz.drawn_questions_count || 0) *
                          (quiz.points_correct || 2)}{" "}
                      pts · 👥 {quiz.participants_count || 0} participant(s)
                    </div>
                  </div>

                  <div className="quiz-row-actions">
                    <span
                      className={`status-pill ${
                        quiz.is_published ? "published" : "draft"
                      }`}
                    >
                      {quiz.is_published ? "✅ Publié" : "📝 Brouillon"}
                    </span>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setQuizToView(quiz)}
                    >
                      👁️ Détails
                    </button>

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
                      🏆 Classement
                    </Link>

                    <Link
                      to={`/teacher/quizzes/${quiz.id}/questions`}
                      className="btn btn-outline btn-sm"
                    >
                      Questions
                    </Link>

                    <Link
                      to={`/teacher/quizzes/${quiz.id}/manage-edit`}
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

        {quizToView && (
          <QuizDetailsModal
            quiz={quizToView}
            onClose={() => setQuizToView(null)}
          />
        )}

        {quizToDelete && (
          <ConfirmDialog
            title="Supprimer ce quiz ?"
            message={`Le quiz « ${quizToDelete.title} » et les résultats de ses participants seront définitivement supprimés. Cette action est irréversible.`}
            confirmLabel="Supprimer définitivement"
            danger
            busy={busyId === quizToDelete.id}
            onCancel={() => setQuizToDelete(null)}
            onConfirm={handleConfirmDelete}
          />
        )}
      </main>
    </div>
  );
}
