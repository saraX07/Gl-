import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import ConfirmDialog from "../components/ConfirmDialog";
import QuizDetailsModal from "../components/QuizDetailsModal";
import Sidebar from "../components/TeacherSidebar";
import {
  fetchTeacherQuizzes,
  QUIZ_CATEGORIES,
  removeTeacherQuiz,
  setQuizPublishStatus,
  shouldUseMock,
} from "../services/quizStore";

export default function ManageQuizzesPage() {
  const { user, isDemo } = useAuth();
  const useMock = shouldUseMock(user, isDemo);

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [quizToView, setQuizToView] = useState(null);
  const [quizToDelete, setQuizToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function loadQuizzes() {
    setLoading(true);
    setError("");
    try {
      const data = await fetchTeacherQuizzes(useMock);
      setQuizzes(data);
    } catch (err) {
      setError(err.message || "Impossible de charger la liste des quiz.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuizzes();
  }, [useMock]);

  async function handleTogglePublish(quiz) {
    setBusyId(quiz.id);
    setError("");
    setFeedback("");
    try {
      const updated = await setQuizPublishStatus(
        quiz.id,
        !quiz.is_published,
        useMock
      );
      setQuizzes((prev) =>
        prev.map((q) => (q.id === updated.id ? { ...q, ...updated } : q))
      );
      setFeedback(
        updated.is_published
          ? `Quiz « ${updated.title} » publié avec succès ! 🚀`
          : `Quiz « ${updated.title} » mis en brouillon.`
      );
    } catch (err) {
      setError(err.message || "Impossible de modifier le statut du quiz.");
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
      await removeTeacherQuiz(quizToDelete.id, useMock);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizToDelete.id));
      setFeedback(`Quiz « ${quizToDelete.title} » supprimé définitivement.`);
      setQuizToDelete(null);
    } catch (err) {
      setError(err.message || "Suppression impossible.");
    } finally {
      setBusyId(null);
    }
  }

  const filteredQuizzes = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      if (statusFilter === "PUBLISHED" && !quiz.is_published) return false;
      if (statusFilter === "DRAFT" && quiz.is_published) return false;
      if (categoryFilter !== "ALL" && quiz.category !== categoryFilter) {
        return false;
      }
      if (qLower) {
        const hay = `${quiz.title} ${quiz.description || ""} ${quiz.category || ""}`.toLowerCase();
        return hay.includes(qLower);
      }
      return true;
    });
  }, [quizzes, searchQuery, statusFilter, categoryFilter]);

  const publishedCount = quizzes.filter((q) => q.is_published).length;
  const draftCount = quizzes.length - publishedCount;

  return (
    <div className="dashboard-layout">
      <Sidebar defaultRole="TEACHER" />

      <main className="dashboard-main">
        <div className="breadcrumb">
          <Link to="/teacher/dashboard">Tableau de bord</Link> / <span>Gérer les quiz</span>
        </div>

        <div className="dashboard-header">
          <div>
            <h1>📚 Gérer mes quiz</h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              Consultez, modifiez, publiez ou supprimez tous vos quiz créés.
            </p>
          </div>
          <Link to="/teacher/quizzes/create" className="btn btn-primary">
            + Créer un quiz 🎯
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {feedback && <div className="alert alert-success">{feedback}</div>}

        <section className="panel-card">
          <div className="filter-toolbar">
            <div className="search-input-wrap">
              <span className="search-icon">🔍</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un quiz par titre, thème..."
              />
            </div>

            <div className="filter-pills-group">
              <button
                type="button"
                className={`filter-tab-btn ${
                  statusFilter === "ALL" ? "active" : ""
                }`}
                onClick={() => setStatusFilter("ALL")}
              >
                Tous ({quizzes.length})
              </button>
              <button
                type="button"
                className={`filter-tab-btn ${
                  statusFilter === "PUBLISHED" ? "active" : ""
                }`}
                onClick={() => setStatusFilter("PUBLISHED")}
              >
                ✅ Publiés ({publishedCount})
              </button>
              <button
                type="button"
                className={`filter-tab-btn ${
                  statusFilter === "DRAFT" ? "active" : ""
                }`}
                onClick={() => setStatusFilter("DRAFT")}
              >
                📝 Brouillons ({draftCount})
              </button>

              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filtrer par catégorie"
              >
                <option value="ALL">Toutes les catégories</option>
                {QUIZ_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="empty-inline-box">
              <p className="muted-text">Chargement de vos quiz...</p>
            </div>
          ) : filteredQuizzes.length === 0 ? (
            <div className="empty-inline-box">
              <p>
                <strong>Aucun quiz ne correspond à votre sélection.</strong>
              </p>
              <p className="muted-text">
                Modifiez vos filtres ou créez un nouveau quiz dès maintenant.
              </p>
              <Link to="/teacher/quizzes/create" className="btn btn-primary btn-sm">
                + Créer un quiz
              </Link>
            </div>
          ) : (
            <div className="manage-quiz-grid">
              {filteredQuizzes.map((quiz) => {
                const questionCount =
                  quiz.bank_count ?? quiz.questions?.length ?? 0;
                const totalPts =
                  quiz.total_points ??
                  (quiz.drawn_questions_count || questionCount) *
                    (quiz.points_correct || 2);

                return (
                  <article key={quiz.id} className="manage-quiz-card">
                    <div className="quiz-card-top">
                      <span className="category-pill">
                        {quiz.category || "Génie logiciel"}
                      </span>
                      <span
                        className={`status-pill ${
                          quiz.is_published ? "published" : "draft"
                        }`}
                      >
                        {quiz.is_published ? "✅ Publié" : "📝 Brouillon"}
                      </span>
                    </div>

                    <h3>{quiz.title}</h3>
                    <p className="manage-quiz-desc">
                      {quiz.description || "Aucune description ajoutée."}
                    </p>

                    <div className="manage-quiz-metrics">
                      <span>❓ {questionCount} question(s)</span>
                      <span>⏱️ {quiz.duration_minutes} min</span>
                      <span>⭐ {totalPts} pts</span>
                      <span>👥 {quiz.participants_count || 0}</span>
                    </div>

                    <div className="manage-quiz-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setQuizToView(quiz)}
                      >
                        👁️ Détails
                      </button>

                      <Link
                        to={`/teacher/quizzes/${quiz.id}/manage-edit`}
                        className="btn btn-outline btn-sm"
                      >
                        ✏️ Modifier
                      </Link>

                      <Link
                        to={`/teacher/quizzes/${quiz.id}/questions`}
                        className="btn btn-outline btn-sm"
                      >
                        ❓ Questions
                      </Link>

                      <Link
                        to={`/teacher/quizzes/${quiz.id}/import`}
                        className="btn btn-outline btn-sm"
                      >
                        📥 Importer
                      </Link>

                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={busyId === quiz.id}
                        onClick={() => handleTogglePublish(quiz)}
                      >
                        {quiz.is_published ? "Dépublier" : "Publier"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        disabled={busyId === quiz.id}
                        onClick={() => setQuizToDelete(quiz)}
                      >
                        🗑️ Supprimer
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {quizToView && (
          <QuizDetailsModal
            quiz={quizToView}
            useMock={useMock}
            onClose={() => setQuizToView(null)}
          />
        )}

        {quizToDelete && (
          <ConfirmDialog
            title="Supprimer ce quiz ?"
            message={`Êtes-vous sûr de vouloir supprimer définitivement « ${quizToDelete.title} » et toutes ses questions ? Cette action est irréversible.`}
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
