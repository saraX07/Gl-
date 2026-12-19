import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Sidebar from "../components/TeacherSidebar";
import {
  appendImportedQuestions,
  fetchTeacherQuizzes,
  formatDifficultyLabel,
  getDifficultyBadgeClass,
  importOpenTrivia,
  shouldUseMock,
} from "../services/quizStore";
import {
  parseQuestionsContent,
  SAMPLE_CSV_CONTENT,
  SAMPLE_JSON_CONTENT,
} from "../utils/importParser";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function ImportQuestionsPage() {
  const { quizId: routeQuizId } = useParams();
  const navigate = useNavigate();
  const { user, isDemo } = useAuth();
  const useMock = shouldUseMock(user, isDemo);

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState(routeQuizId || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [previewResult, setPreviewResult] = useState(null);
  const [dragging, setDragging] = useState(false);

  const [loadingList, setLoadingList] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    setLoadingList(true);
    fetchTeacherQuizzes(useMock)
      .then((list) => {
        setQuizzes(list);
        if (!routeQuizId && list.length > 0) {
          setSelectedQuizId(String(list[0].id));
        } else if (routeQuizId) {
          setSelectedQuizId(String(routeQuizId));
        }
      })
      .catch((err) => setError(err.message || "Impossible de charger vos quiz."))
      .finally(() => setLoadingList(false));
  }, [routeQuizId, useMock]);

  function handleSelectQuiz(newId) {
    setSelectedQuizId(newId);
    if (newId) {
      navigate(`/teacher/quizzes/${newId}/import`, { replace: true });
    }
  }

  function processFileContent(name, content, fileObj = null) {
    setError("");
    setFeedback("");
    setFileName(name);
    setSelectedFile(fileObj);
    const parsed = parseQuestionsContent(name, content);
    setPreviewResult(parsed);
  }

  function handleFileChange(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      processFileContent(file.name, String(reader.result || ""), file);
    };
    reader.onerror = () => {
      setError("Impossible de lire ce fichier. Vérifiez son encodage UTF-8.");
    };
    reader.readAsText(file, "UTF-8");
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileChange(file);
  }

  function loadSample(type) {
    if (type === "csv") {
      const sampleFile = new File([SAMPLE_CSV_CONTENT], "exemple-questions.csv", {
        type: "text/csv",
      });
      processFileContent("exemple-questions.csv", SAMPLE_CSV_CONTENT, sampleFile);
    } else {
      const sampleFile = new File(
        [SAMPLE_JSON_CONTENT],
        "exemple-questions.json",
        { type: "application/json" }
      );
      processFileContent(
        "exemple-questions.json",
        SAMPLE_JSON_CONTENT,
        sampleFile
      );
    }
  }

  async function handleConfirmImport() {
    if (!selectedQuizId || !previewResult?.validQuestions?.length) return;
    setImporting(true);
    setError("");
    setFeedback("");
    try {
      const report = await appendImportedQuestions(
        selectedQuizId,
        previewResult.validQuestions,
        selectedFile,
        useMock
      );
      setFeedback(
        `🎉 ${report.imported_count} question(s) importée(s) dans le quiz avec succès !`
      );
      const updatedList = await fetchTeacherQuizzes(useMock);
      setQuizzes(updatedList);
      setPreviewResult(null);
      setSelectedFile(null);
      setFileName("");
    } catch (err) {
      setError(err.message || "Erreur lors de l'importation des questions.");
    } finally {
      setImporting(false);
    }
  }

  async function handleOpenTdb() {
    if (!selectedQuizId) return;
    setImporting(true);
    setError("");
    setFeedback("");
    try {
      const report = await importOpenTrivia(selectedQuizId, 5, useMock);
      setFeedback(
        `✨ ${report.imported_count} question(s) tech ajoutée(s) depuis Open Trivia DB !`
      );
      const updatedList = await fetchTeacherQuizzes(useMock);
      setQuizzes(updatedList);
    } catch (err) {
      setError(err.message || "Import Open Trivia DB indisponible.");
    } finally {
      setImporting(false);
    }
  }

  const selectedQuiz = quizzes.find((q) => String(q.id) === String(selectedQuizId));

  return (
    <div className="dashboard-layout">
      <Sidebar defaultRole="TEACHER" />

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
              Chargez un fichier CSV ou JSON, vérifiez l&apos;aperçu et corrigez
              les éventuelles erreurs de validation avant import.
            </p>
          </div>
        </div>

        {!loadingList && quizzes.length === 0 ? (
          <section className="empty-state-card">
            <h2>Aucun quiz disponible</h2>
            <p>Créez d&apos;abord un quiz avant d&apos;importer des questions.</p>
            <Link
              to="/teacher/quizzes/create"
              className="btn btn-primary"
              style={{ marginTop: "1rem" }}
            >
              + Créer un quiz
            </Link>
          </section>
        ) : (
          <div className="quiz-form-stack">
            <section className="panel-card quiz-picker-bar" style={{ marginBottom: 0 }}>
              <label className="field">
                <span>🎯 Importer dans le quiz</span>
                <select
                  value={selectedQuizId}
                  onChange={(e) => handleSelectQuiz(e.target.value)}
                >
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} ({q.bank_count ?? q.questions?.length ?? 0}{" "}
                      question(s) actuelle(s))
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

            {error && <div className="alert alert-error">{error}</div>}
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

            <section className="panel-card">
              <h2>📂 Sélectionner un fichier CSV ou JSON</h2>
              <p className="muted-text" style={{ margin: "0.3rem 0 1rem" }}>
                Déposez votre fichier ci-dessous pour générer un aperçu
                instantané avec validation ligne par ligne.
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
                {fileName && (
                  <span className="upload-file-chip">📄 {fileName}</span>
                )}
                <input
                  type="file"
                  accept=".csv,.json"
                  hidden
                  onChange={(e) => {
                    handleFileChange(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              <div className="import-actions" style={{ marginTop: "1rem" }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => loadSample("csv")}
                >
                  ✨ Tester un exemple CSV (avec erreur)
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => loadSample("json")}
                >
                  ✨ Tester un exemple JSON
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={importing || !selectedQuizId}
                  onClick={handleOpenTdb}
                >
                  🌐 + 5 questions Open Trivia DB
                </button>
              </div>
            </section>

            {previewResult && (
              <>
                <section className="summary-strip" style={{ marginTop: 0 }}>
                  <div>
                    <span className="muted-text">Format détecté</span>
                    <strong className="purple-text">{previewResult.format}</strong>
                  </div>
                  <div>
                    <span className="muted-text">Lignes analysées</span>
                    <strong className="purple-text">
                      {previewResult.totalRows}
                    </strong>
                  </div>
                  <div>
                    <span className="muted-text">Questions valides</span>
                    <strong style={{ color: "var(--success)" }}>
                      {previewResult.validQuestions.length}
                    </strong>
                  </div>
                  <div>
                    <span className="muted-text">Erreurs détectées</span>
                    <strong
                      style={{
                        color:
                          previewResult.errors.length > 0
                            ? "var(--danger)"
                            : "var(--success)",
                      }}
                    >
                      {previewResult.errors.length}
                    </strong>
                  </div>
                </section>

                {previewResult.errors.length > 0 && (
                  <section className="panel-card">
                    <div className="panel-header">
                      <h2 style={{ color: "var(--danger)" }}>
                        ⚠️ Erreurs de validation ({previewResult.errors.length})
                      </h2>
                      <span className="muted-text">
                        Ces lignes seront ignorées lors de l&apos;import
                      </span>
                    </div>
                    <div className="validation-errors-list">
                      {previewResult.errors.map((err, idx) => (
                        <div key={idx} className="validation-error-row">
                          <span className="error-line-badge">
                            Ligne {err.rowNumber || "—"}
                          </span>
                          <div>
                            <strong>{err.reason}</strong>
                            {err.rawPreview && (
                              <div className="muted-text">
                                Aperçu : {err.rawPreview}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {previewResult.validQuestions.length > 0 && (
                  <section className="panel-card">
                    <div className="panel-header">
                      <div>
                        <h2>
                          👀 Aperçu des questions valides (
                          {previewResult.validQuestions.length})
                        </h2>
                        <span className="muted-text">
                          Prêtes à être ajoutées à «{" "}
                          {selectedQuiz?.title || "votre quiz"} »
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={importing}
                        onClick={handleConfirmImport}
                      >
                        {importing
                          ? "Import en cours..."
                          : `Importer ${previewResult.validQuestions.length} question(s) →`}
                      </button>
                    </div>

                    <div className="detail-questions-list">
                      {previewResult.validQuestions.map((q, idx) => (
                        <div key={idx} className="detail-question-item">
                          <div className="detail-question-top">
                            <strong>Question {idx + 1}</strong>
                            <div className="detail-badges-row">
                              <span
                                className={getDifficultyBadgeClass(q.difficulty)}
                              >
                                {formatDifficultyLabel(q.difficulty)}
                              </span>
                              <span className="points-pill">
                                {q.points} pt(s)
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
                          {q.explanation && (
                            <p className="detail-explanation">
                              💡 {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            <section className="panel-card">
              <h2>📖 Formats attendus</h2>
              <div className="sample-format-grid">
                <div>
                  <strong>Format CSV (séparateur ; ou ,)</strong>
                  <pre className="sample-code-box">
                    {`prompt;difficulty;points;choice_a;choice_b;correct
Combien de couches OSI ?;facile;2;5;7;B`}
                  </pre>
                </div>
                <div>
                  <strong>Format JSON</strong>
                  <pre className="sample-code-box">
                    {`[{
  "prompt": "Que signifie SQL ?",
  "difficulty": "EASY",
  "points": 2,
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
