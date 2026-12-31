import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Sidebar from "../components/TeacherSidebar";
import {
  ALLOW_DEV_PREVIEW,
  fetchOpenTdbPreview,
  fetchTeacherQuizzes,
  formatDifficultyLabel,
  getDifficultyBadgeClass,
  saveSelectedOpenTdbQuestions,
  uploadQuestionsCsvOrJson,
} from "../services/quizStore";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function ImportQuestionsPage() {
  const { quizId: routeQuizId } = useParams();
  const navigate = useNavigate();
  const { user, isDemo } = useAuth();
  const isRealSession = Boolean(user) && !isDemo;
  const isDevPreview = ALLOW_DEV_PREVIEW && Boolean(user) && isDemo;

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState(routeQuizId || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragging, setDragging] = useState(false);

  const [importReport, setImportReport] = useState(null);
  const [otdbAmount, setOtdbAmount] = useState(5);
  const [otdbDifficulty, setOtdbDifficulty] = useState("");
  const [otdbPreview, setOtdbPreview] = useState([]);
  const [selectedTempIds, setSelectedTempIds] = useState([]);
  const [loadingOtdb, setLoadingOtdb] = useState(false);

  const [loadingList, setLoadingList] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  async function loadQuizzes() {
    if (!isRealSession) {
      setQuizzes([]);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    setError("");
    try {
      const list = await fetchTeacherQuizzes();
      setQuizzes(list);
      if (!routeQuizId && list.length > 0) {
        setSelectedQuizId(String(list[0].id));
      } else if (routeQuizId) {
        setSelectedQuizId(String(routeQuizId));
      }
    } catch (err) {
      setError(err.message || "Impossible de charger vos quiz.");
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    loadQuizzes();
  }, [routeQuizId, isRealSession]);

  if (!isRealSession && !isDevPreview) {
    return <Navigate to="/login" replace />;
  }

  function handleSelectQuiz(newId) {
    setSelectedQuizId(newId);
    setImportReport(null);
    setFeedback("");
    if (newId) {
      navigate(`/teacher/quizzes/${newId}/import`, { replace: true });
    }
  }

  function handleFileChosen(file) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".json")) {
      setError("Format non supporté. Choisissez un fichier .csv ou .json.");
      return;
    }
    setError("");
    setFeedback("");
    setImportReport(null);
    setSelectedFile(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileChosen(file);
  }

  async function handleUploadImport() {
    if (!selectedQuizId || !selectedFile) return;
    setImporting(true);
    setError("");
    setFeedback("");
    setImportReport(null);
    try {
      const report = await uploadQuestionsCsvOrJson(
        selectedQuizId,
        selectedFile
      );
      setImportReport(report);
      if (report.imported_count > 0) {
        setFeedback(
          `${report.imported_count} question(s) importée(s) et enregistrée(s) dans la base de données !`
        );
      }
      setSelectedFile(null);
      await loadQuizzes();
    } catch (err) {
      setError(err.message || "Erreur lors de l'importation du fichier.");
    } finally {
      setImporting(false);
    }
  }

  async function handleFetchOpenTdb() {
    setLoadingOtdb(true);
    setError("");
    setFeedback("");
    try {
      const items = await fetchOpenTdbPreview(otdbAmount, otdbDifficulty);
      setOtdbPreview(items);
      setSelectedTempIds(items.map((item) => item.temp_id));
      if (items.length === 0) {
        setError(
          "Aucune question retournée par Open Trivia DB pour ce filtre."
        );
      }
    } catch (err) {
      setError(
        err.message || "Impossible de récupérer les questions Open Trivia DB."
      );
    } finally {
      setLoadingOtdb(false);
    }
  }

  function toggleOtdbSelection(tempId) {
    setSelectedTempIds((prev) =>
      prev.includes(tempId)
        ? prev.filter((id) => id !== tempId)
        : [...prev, tempId]
    );
  }

  async function handleImportSelectedOtdb() {
    if (!selectedQuizId || selectedTempIds.length === 0) return;
    setImporting(true);
    setError("");
    setFeedback("");
    try {
      const toSave = otdbPreview
        .filter((item) => selectedTempIds.includes(item.temp_id))
        .map((item) => ({
          prompt: item.prompt,
          difficulty: item.difficulty,
          explanation: item.explanation || null,
          choices: item.choices,
        }));
      const report = await saveSelectedOpenTdbQuestions(selectedQuizId, toSave);
      setImportReport(report);
      setFeedback(
        `${report.imported_count} question(s) Open Trivia DB ajoutée(s) à votre quiz !`
      );
      setOtdbPreview([]);
      setSelectedTempIds([]);
      await loadQuizzes();
    } catch (err) {
      setError(
        err.message || "Erreur lors de l'ajout des questions sélectionnées."
      );
    } finally {
      setImporting(false);
    }
  }

  const selectedQuiz = quizzes.find(
    (q) => String(q.id) === String(selectedQuizId)
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <div className="breadcrumb">
          <Link to="/teacher/dashboard">Tableau de bord</Link> /{" "}
          <Link to="/teacher/quizzes">Gérer les quiz</Link> /{" "}
          <span>Importer des questions</span>
        </div>

        <div className="dashboard-header">
          <div>
            <h1>📥 Importer des questions</h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              Importez des questions depuis un fichier CSV/JSON ou sélectionnez
              des questions techniques depuis Open Trivia DB.
            </p>
          </div>
        </div>

        {isDevPreview && (
          <div className="alert alert-info">
            Aperçu UI local actif : connectez-vous avec un compte enseignant
            réel pour importer des questions dans Supabase.
          </div>
        )}
        {error && (
          <div className="alert alert-error">
            <div>{error}</div>
            {quizzes.length === 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginTop: "0.6rem" }}
                onClick={loadQuizzes}
              >
                Réessayer
              </button>
            )}
          </div>
        )}

        {feedback && (
          <div className="alert alert-success">
            {feedback}{" "}
            {selectedQuizId && (
              <Link
                to={`/teacher/quizzes/${selectedQuizId}/questions`}
                className="purple-link"
                style={{ marginLeft: "0.5rem" }}
              >
                Voir les questions →
              </Link>
            )}
          </div>
        )}

        {loadingList ? (
          <div className="empty-state-card">
            <p>Chargement de vos quiz...</p>
          </div>
        ) : quizzes.length === 0 ? (
          <section className="empty-state-card">
            <h2>
              Vous n&apos;avez pas encore créé de quiz. Créez votre premier quiz
              !
            </h2>
            <p>
              Créez d&apos;abord un quiz pour pouvoir y importer des questions
              CSV, JSON ou Open Trivia DB.
            </p>
            <Link
              to="/teacher/quizzes/create"
              className="btn btn-primary"
              style={{ marginTop: "1.1rem" }}
            >
              + Créer un quiz
            </Link>
          </section>
        ) : (
          <div className="quiz-form-stack">
            <section
              className="panel-card quiz-picker-bar"
              style={{ marginBottom: 0 }}
            >
              <label className="field">
                <span>🎯 Importer dans le quiz</span>
                <select
                  value={selectedQuizId}
                  onChange={(e) => handleSelectQuiz(e.target.value)}
                >
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} ({q.category || "Génie logiciel"} ·{" "}
                      {q.bank_count ?? q.questions?.length ?? 0} question(s))
                    </option>
                  ))}
                </select>
              </label>

              {selectedQuizId && (
                <div className="step-tabs-row" style={{ marginBottom: 0 }}>
                  <Link
                    to={`/teacher/quizzes/${selectedQuizId}/manage-edit`}
                    className="step-tab-chip"
                  >
                    1. Paramètres
                  </Link>
                  <Link
                    to={`/teacher/quizzes/${selectedQuizId}/questions`}
                    className="step-tab-chip"
                  >
                    2. Questions
                  </Link>
                  <Link
                    to={`/teacher/quizzes/${selectedQuizId}/import`}
                    className="step-tab-chip active"
                  >
                    3. Importer
                  </Link>
                </div>
              )}
            </section>

            {/* Section 1 : CSV / JSON via Backend */}
            <section className="panel-card">
              <h2>📂 Importer un fichier CSV ou JSON</h2>
              <p className="muted-text" style={{ margin: "0.3rem 0 1rem" }}>
                Le fichier est validé côté serveur. Les lignes valides sont
                enregistrées dans Supabase même si certaines lignes sont
                rejetées.
              </p>

              <label
                className={`upload-dropzone ${dragging ? "dragging" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                <span className="upload-icon-circle">📥</span>
                <strong>Glissez-déposez un fichier .csv ou .json ici</strong>
                <span className="muted-text">
                  ou cliquez pour parcourir votre ordinateur
                </span>
                {selectedFile && (
                  <span className="upload-file-chip">
                    📄 {selectedFile.name}
                  </span>
                )}
                <input
                  type="file"
                  accept=".csv,.json"
                  hidden
                  onChange={(e) => {
                    handleFileChosen(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              <div className="import-actions" style={{ marginTop: "1rem" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedFile || importing}
                  onClick={handleUploadImport}
                >
                  {importing
                    ? "Importation en cours..."
                    : "Importer dans le quiz"}
                </button>
                {selectedFile && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={importing}
                    onClick={() => setSelectedFile(null)}
                  >
                    Retirer le fichier
                  </button>
                )}
              </div>
            </section>

            {/* Rapport d'importation */}
            {importReport && (
              <section className="panel-card">
                <div className="panel-header">
                  <h2>📊 Rapport d&apos;importation</h2>
                  <span className="muted-text">
                    Quiz : {selectedQuiz?.title || ""}
                  </span>
                </div>

                <div className="summary-strip" style={{ marginTop: 0 }}>
                  <div>
                    <span className="muted-text">Lignes analysées</span>
                    <strong className="purple-text">
                      {importReport.total_rows}
                    </strong>
                  </div>
                  <div>
                    <span className="muted-text">Importées</span>
                    <strong style={{ color: "var(--success)" }}>
                      {importReport.imported_count}
                    </strong>
                  </div>
                  <div>
                    <span className="muted-text">Rejetées</span>
                    <strong
                      style={{
                        color:
                          importReport.rejected_count > 0
                            ? "var(--danger)"
                            : "var(--success)",
                      }}
                    >
                      {importReport.rejected_count}
                    </strong>
                  </div>
                </div>

                {importReport.errors && importReport.errors.length > 0 && (
                  <div className="validation-errors-list">
                    {importReport.errors.map((err, idx) => (
                      <div key={idx} className="validation-error-row">
                        <span className="error-line-badge">
                          Ligne {err.row_number || "—"}
                        </span>
                        <div>
                          <strong>{err.reason}</strong>
                          {err.raw_preview && (
                            <div className="muted-text">
                              Aperçu : {err.raw_preview}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Section 2 : Open Trivia DB avec sélection */}
            <section className="panel-card">
              <div className="panel-header">
                <div>
                  <h2>🌐 Importer depuis Open Trivia DB</h2>
                  <span className="muted-text">
                    Chargez des questions techniques, sélectionnez celles que
                    vous voulez et ajoutez-les au quiz.
                  </span>
                </div>
              </div>

              <div className="three-cols" style={{ alignItems: "end" }}>
                <label className="field">
                  <span>Nombre de questions</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={otdbAmount}
                    onChange={(e) => setOtdbAmount(Number(e.target.value) || 5)}
                  />
                </label>

                <label className="field">
                  <span>Difficulté</span>
                  <select
                    value={otdbDifficulty}
                    onChange={(e) => setOtdbDifficulty(e.target.value)}
                  >
                    <option value="">Toutes</option>
                    <option value="easy">Facile</option>
                    <option value="medium">Moyen</option>
                    <option value="hard">Difficile</option>
                  </select>
                </label>

                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={loadingOtdb || importing}
                  onClick={handleFetchOpenTdb}
                >
                  {loadingOtdb ? "Chargement..." : "🔎 Charger des questions"}
                </button>
              </div>

              {otdbPreview.length > 0 && (
                <div style={{ marginTop: "1.25rem" }}>
                  <div className="panel-header">
                    <span className="muted-text">
                      {selectedTempIds.length} / {otdbPreview.length}{" "}
                      question(s) sélectionnée(s)
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={selectedTempIds.length === 0 || importing}
                      onClick={handleImportSelectedOtdb}
                    >
                      {importing
                        ? "Ajout en cours..."
                        : `Ajouter la sélection (${selectedTempIds.length})`}
                    </button>
                  </div>

                  <div className="detail-questions-list">
                    {otdbPreview.map((q) => {
                      const isSelected = selectedTempIds.includes(q.temp_id);
                      return (
                        <div
                          key={q.temp_id}
                          className={`detail-question-item otdb-select-card ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() => toggleOtdbSelection(q.temp_id)}
                        >
                          <div className="detail-question-top">
                            <div className="question-head-meta">
                              <input
                                type="checkbox"
                                className="otdb-checkbox"
                                checked={isSelected}
                                onChange={() => toggleOtdbSelection(q.temp_id)}
                                onClick={(e) => e.stopPropagation()}
                              />
                              <span
                                className={getDifficultyBadgeClass(
                                  q.difficulty
                                )}
                              >
                                {formatDifficultyLabel(q.difficulty)}
                              </span>
                            </div>
                          </div>
                          <p className="detail-question-prompt">{q.prompt}</p>
                          <div className="detail-choices-grid">
                            {q.choices.map((c, cIdx) => (
                              <div
                                key={cIdx}
                                className={`detail-choice-chip ${
                                  c.is_correct ? "correct" : ""
                                }`}
                              >
                                <span className="detail-choice-letter">
                                  {LETTERS[cIdx] || cIdx + 1}
                                </span>
                                <span>{c.label}</span>
                                {c.is_correct && (
                                  <span className="check-mark">✓</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Formats attendus */}
            <section className="panel-card">
              <h2>📖 Formats CSV / JSON attendus</h2>
              <div className="sample-format-grid">
                <div>
                  <strong>Format CSV (séparateur ; ou ,)</strong>
                  <pre className="sample-code-box">
                    {`prompt;difficulty;points;choice_a;choice_b;correct;explanation
Combien de couches OSI ?;facile;2;5;7;B;Le modèle OSI compte 7 couches.`}
                  </pre>
                </div>
                <div>
                  <strong>Format JSON</strong>
                  <pre className="sample-code-box">
                    {`[{
  "prompt": "Que signifie SQL ?",
  "difficulty": "EASY",
  "points": 2,
  "explanation": "Langage de requête structuré",
  "choices": [
    { "label": "Structured Query Language", "is_correct": true },
    { "label": "Simple Quick Logic", "is_correct": false }
  ]
}]`}
                  </pre>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
