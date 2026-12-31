import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Sidebar from "../components/TeacherSidebar";
import {
  ALLOW_DEV_PREVIEW,
  fetchTeacherQuizDetail,
  QUIZ_CATEGORIES,
  saveExistingQuiz,
  saveNewQuiz,
} from "../services/quizStore";

export default function CreateQuizPage() {
  const { quizId } = useParams();
  const isEdit = Boolean(quizId);
  const navigate = useNavigate();
  const { user, isDemo } = useAuth();
  const isRealSession = Boolean(user) && !isDemo;
  const isDevPreview = ALLOW_DEV_PREVIEW && Boolean(user) && isDemo;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(QUIZ_CATEGORIES[0].value);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [networkGraceSeconds, setNetworkGraceSeconds] = useState(15);
  const [gradingScale, setGradingScale] = useState(20);
  const [pointsCorrect, setPointsCorrect] = useState(2);
  const [pointsWrong, setPointsWrong] = useState(0.5);
  const [easyCount, setEasyCount] = useState(0);
  const [mediumCount, setMediumCount] = useState(0);
  const [hardCount, setHardCount] = useState(0);
  const [existingQuestions, setExistingQuestions] = useState([]);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    if (!isRealSession) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchTeacherQuizDetail(quizId)
      .then((data) => {
        if (cancelled) return;
        setTitle(data.title || "");
        setDescription(data.description || "");
        setCategory(data.category || QUIZ_CATEGORIES[0].value);
        setDurationMinutes(data.duration_minutes ?? 15);
        setNetworkGraceSeconds(data.network_grace_seconds ?? 15);
        setPointsCorrect(data.points_correct ?? 2);
        setPointsWrong(Math.abs(Number(data.points_wrong ?? 0.5)));
        setEasyCount(data.easy_count ?? 0);
        setMediumCount(data.medium_count ?? 0);
        setHardCount(data.hard_count ?? 0);
        setExistingQuestions(data.questions || []);
        setGradingScale(
          data.total_points ||
            Math.max(
              1,
              (data.questions?.length || 10) * Number(data.points_correct || 2)
            )
        );
      })
      .catch((err) => {
        if (!cancelled)
          setError(err.message || "Impossible de charger ce quiz.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [quizId, isEdit, isRealSession]);

  if (!isRealSession && !isDevPreview) {
    return <Navigate to="/login" replace />;
  }

  const bankStats = {
    EASY: existingQuestions.filter((q) => q.difficulty === "EASY").length,
    MEDIUM: existingQuestions.filter((q) => q.difficulty === "MEDIUM").length,
    HARD: existingQuestions.filter((q) => q.difficulty === "HARD").length,
  };
  const drawnSum = Number(easyCount) + Number(mediumCount) + Number(hardCount);
  const drawnTotal = drawnSum > 0 ? drawnSum : existingQuestions.length;
  const computedMaxScore = Number(
    (drawnTotal * Number(pointsCorrect || 0)).toFixed(1)
  );

  async function handleSave(e, goToQuestions = false) {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }
    setError("");

    if (!isRealSession) {
      setError(
        "Connectez-vous avec un compte enseignant réel pour enregistrer un quiz dans Supabase."
      );
      return;
    }

    if (title.trim().length < 2) {
      setError("Le titre du quiz doit contenir au moins 2 caractères.");
      return;
    }

    setSaving(true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      duration_minutes: Number(durationMinutes),
      network_grace_seconds: Number(networkGraceSeconds),
      total_points: Number(gradingScale),
      points_correct: Number(pointsCorrect),
      points_wrong: Math.abs(Number(pointsWrong || 0)),
      easy_count: Number(easyCount),
      medium_count: Number(mediumCount),
      hard_count: Number(hardCount),
      questions: existingQuestions.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        difficulty: q.difficulty || "MEDIUM",
        points: Number(q.points ?? pointsCorrect ?? 2),
        explanation: q.explanation?.trim() || null,
        choices: (q.choices || []).filter((c) => c.label?.trim().length > 0),
      })),
    };

    try {
      const saved = isEdit
        ? await saveExistingQuiz(quizId, payload)
        : await saveNewQuiz(payload);

      if (goToQuestions) {
        navigate(`/teacher/quizzes/${saved.id}/questions`);
      } else {
        navigate("/teacher/quizzes");
      }
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement du quiz.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <div className="breadcrumb">
          <Link to="/teacher/dashboard">Tableau de bord</Link> /{" "}
          <Link to="/teacher/quizzes">Gérer les quiz</Link> /{" "}
          <span>{isEdit ? "Modifier le quiz" : "Créer un quiz"}</span>
        </div>

        <div className="dashboard-header">
          <div>
            <h1>
              {isEdit ? "✏️ Modifier le quiz" : "🎯 Créer un nouveau quiz"}
            </h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              Configurez les informations générales, la catégorie, la durée et
              le barème de notation.
            </p>
          </div>
          {isEdit && (
            <span
              className={`status-pill ${
                existingQuestions.length > 0 ? "published" : "draft"
              }`}
            >
              ❓ {existingQuestions.length} question(s) dans la banque
            </span>
          )}
        </div>

        {isEdit && (
          <div className="step-tabs-row">
            <Link
              to={`/teacher/quizzes/${quizId}/manage-edit`}
              className="step-tab-chip active"
            >
              1. Paramètres du quiz
            </Link>
            <Link
              to={`/teacher/quizzes/${quizId}/questions`}
              className="step-tab-chip"
            >
              2. Questions ({existingQuestions.length})
            </Link>
            <Link
              to={`/teacher/quizzes/${quizId}/import`}
              className="step-tab-chip"
            >
              3. Importer
            </Link>
          </div>
        )}

        {isDevPreview && (
          <div className="alert alert-info">
            Aperçu UI local actif : vous pouvez tester l&apos;interface, mais
            l&apos;enregistrement réel nécessite une connexion avec un compte
            enseignant (JWT valide).
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state-card">Chargement du quiz...</div>
        ) : (
          <form
            onSubmit={(e) => handleSave(e, false)}
            noValidate
            className="quiz-form-stack"
          >
            <section className="panel-card">
              <h2>🎯 Informations générales</h2>
              <p className="muted-text" style={{ margin: "0.3rem 0 1rem" }}>
                Donnez un titre clair et choisissez la catégorie thématique.
              </p>

              <div className="form">
                <div className="two-cols">
                  <label className="field">
                    <span>📝 Titre du quiz</span>
                    <input
                      type="text"
                      minLength={2}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex. Réseaux : OSI et TCP/IP"
                    />
                  </label>

                  <label className="field">
                    <span>📚 Catégorie</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {QUIZ_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="field">
                  <span>💬 Description & consignes</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Présentez les thèmes abordés et les consignes pour vos étudiants..."
                  />
                </label>
              </div>
            </section>

            <section className="panel-card">
              <h2>⏱️ Configuration de la durée</h2>
              <p className="muted-text" style={{ margin: "0.3rem 0 1rem" }}>
                Définissez le temps imparti et la tolérance réseau côté serveur.
              </p>

              <div className="two-cols">
                <label className="field">
                  <span>Durée du quiz (minutes)</span>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Marge réseau (secondes)</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={networkGraceSeconds}
                    onChange={(e) => setNetworkGraceSeconds(e.target.value)}
                  />
                </label>
              </div>
            </section>

            <section className="panel-card">
              <h2>⭐ Barème & total des points</h2>
              <p className="muted-text" style={{ margin: "0.3rem 0 1rem" }}>
                Configurez la note finale du quiz et les règles de notation.
              </p>

              <div className="three-cols">
                <label className="field">
                  <span>Barème / Total des points</span>
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    max={200}
                    value={gradingScale}
                    onChange={(e) => setGradingScale(e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Points par bonne réponse</span>
                  <input
                    type="number"
                    step="0.25"
                    min={0.25}
                    value={pointsCorrect}
                    onChange={(e) => setPointsCorrect(e.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Pénalité mauvaise réponse</span>
                  <input
                    type="number"
                    step="0.25"
                    min={0}
                    value={pointsWrong}
                    onChange={(e) => setPointsWrong(e.target.value)}
                  />
                </label>
              </div>

              <div className="three-cols" style={{ marginTop: "1.1rem" }}>
                <label className="field">
                  <span>Tirage · Faciles</span>
                  <input
                    type="number"
                    min={0}
                    value={easyCount}
                    onChange={(e) => setEasyCount(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Tirage · Moyennes</span>
                  <input
                    type="number"
                    min={0}
                    value={mediumCount}
                    onChange={(e) => setMediumCount(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Tirage · Difficiles</span>
                  <input
                    type="number"
                    min={0}
                    value={hardCount}
                    onChange={(e) => setHardCount(e.target.value)}
                  />
                </label>
              </div>

              <p className="bank-hint">
                Laissez les champs de tirage à 0 pour inclure toute la banque.
                {isEdit &&
                  ` Disponible : ${bankStats.EASY} facile(s), ${bankStats.MEDIUM} moyenne(s), ${bankStats.HARD} difficile(s).`}
              </p>

              <div className="summary-strip">
                <div>
                  <span className="muted-text">Catégorie</span>
                  <strong className="purple-text">{category}</strong>
                </div>
                <div>
                  <span className="muted-text">Total / Barème</span>
                  <strong className="purple-text">
                    {gradingScale} pts
                    {drawnTotal > 0 && computedMaxScore !== Number(gradingScale)
                      ? ` (calculé : ${computedMaxScore})`
                      : ""}
                  </strong>
                </div>
                <div>
                  <span className="muted-text">Durée</span>
                  <strong className="purple-text">{durationMinutes} min</strong>
                </div>
                <div>
                  <span className="muted-text">Notation</span>
                  <strong className="purple-text">
                    +{pointsCorrect} / -{Math.abs(Number(pointsWrong || 0))}
                  </strong>
                </div>
              </div>
            </section>

            {error && (
              <div className="alert alert-error save-status-banner">
                {error}
              </div>
            )}

            <div className="form-actions-bar">
              <Link to="/teacher/quizzes" className="btn btn-outline">
                Annuler
              </Link>
              <button
                type="button"
                className="btn btn-outline"
                disabled={saving}
                onClick={(e) => handleSave(e, true)}
              >
                Enregistrer & Ajouter des questions →
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? "Enregistrement..."
                  : isEdit
                    ? "Enregistrer les modifications"
                    : "Enregistrer le quiz"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
