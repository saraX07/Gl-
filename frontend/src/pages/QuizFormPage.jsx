import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import {
  createQuiz,
  getTeacherQuizDetail,
  importOpenTdbQuestions,
  importQuestionsFile,
  updateQuiz,
} from "../api";
import Sidebar from "../components/Sidebar";
import { DEMO_QUIZZES } from "../demoData";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function emptyQuestion() {
  return {
    prompt: "",
    difficulty: "MEDIUM",
    explanation: "",
    choices: [
      { label: "", is_correct: true },
      { label: "", is_correct: false },
      { label: "", is_correct: false },
      { label: "", is_correct: false },
    ],
  };
}

export default function QuizFormPage() {
  const { quizId } = useParams();
  const isEdit = Boolean(quizId);
  const navigate = useNavigate();
  const { user, isDemo } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [networkGraceSeconds, setNetworkGraceSeconds] = useState(15);
  const [pointsCorrect, setPointsCorrect] = useState(2);
  const [pointsWrong, setPointsWrong] = useState(0.5);
  const [easyCount, setEasyCount] = useState(0);
  const [mediumCount, setMediumCount] = useState(0);
  const [hardCount, setHardCount] = useState(0);
  const [questions, setQuestions] = useState([emptyQuestion()]);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [importReport, setImportReport] = useState(null);
  const [importing, setImporting] = useState(false);

  async function loadDetail() {
    if (!isEdit) return;
    if (!user || isDemo) {
      const demo =
        DEMO_QUIZZES.find((q) => String(q.id) === String(quizId)) ||
        DEMO_QUIZZES[0];
      setTitle(demo.title);
      setDescription(demo.description);
      setDurationMinutes(demo.duration_minutes);
      setPointsCorrect(demo.points_correct);
      setPointsWrong(demo.points_wrong);
      setEasyCount(demo.easy_count);
      setMediumCount(demo.medium_count);
      setHardCount(demo.hard_count);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getTeacherQuizDetail(quizId);
      setTitle(data.title);
      setDescription(data.description);
      setDurationMinutes(data.duration_minutes);
      setNetworkGraceSeconds(data.network_grace_seconds);
      setPointsCorrect(data.points_correct);
      setPointsWrong(data.points_wrong);
      setEasyCount(data.easy_count);
      setMediumCount(data.medium_count);
      setHardCount(data.hard_count);
      setQuestions(
        data.questions.length > 0
          ? data.questions.map((q) => ({
              prompt: q.prompt,
              difficulty: q.difficulty,
              explanation: q.explanation || "",
              choices: q.choices.map((c) => ({
                label: c.label,
                is_correct: c.is_correct,
              })),
            }))
          : [emptyQuestion()]
      );
    } catch (err) {
      setError(err.message || "Impossible de charger ce quiz.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [quizId]);

  function updateQuestion(qIndex, patch) {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, ...patch } : q))
    );
  }

  function updateChoiceLabel(qIndex, cIndex, label) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        return {
          ...q,
          choices: q.choices.map((c, ci) =>
            ci === cIndex ? { ...c, label } : c
          ),
        };
      })
    );
  }

  function setCorrectChoice(qIndex, cIndex) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        return {
          ...q,
          choices: q.choices.map((c, ci) => ({
            ...c,
            is_correct: ci === cIndex,
          })),
        };
      })
    );
  }

  function removeQuestion(qIndex) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIndex));
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      title,
      description,
      duration_minutes: Number(durationMinutes),
      network_grace_seconds: Number(networkGraceSeconds),
      points_correct: Number(pointsCorrect),
      points_wrong: Number(pointsWrong),
      easy_count: Number(easyCount),
      medium_count: Number(mediumCount),
      hard_count: Number(hardCount),
      questions: questions.map((q) => ({
        prompt: q.prompt,
        difficulty: q.difficulty,
        explanation: q.explanation?.trim() || null,
        choices: q.choices.filter((c) => c.label.trim().length > 0),
      })),
    };

    try {
      if (isEdit) {
        await updateQuiz(quizId, payload);
      } else {
        await createQuiz(payload);
      }
      navigate("/teacher");
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !isEdit) return;
    setImporting(true);
    setError("");
    try {
      const report = await importQuestionsFile(quizId, file);
      setImportReport(report);
      await loadDetail();
    } catch (err) {
      setError(err.message || "Erreur lors de l'import.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  async function handleOpenTdbImport() {
    if (!isEdit) return;
    setImporting(true);
    setError("");
    try {
      const report = await importOpenTdbQuestions(quizId, 5);
      setImportReport(report);
      await loadDetail();
    } catch (err) {
      setError(err.message || "Erreur lors de l'import Open Trivia DB.");
    } finally {
      setImporting(false);
    }
  }

  const bankStats = {
    EASY: questions.filter((q) => q.difficulty === "EASY").length,
    MEDIUM: questions.filter((q) => q.difficulty === "MEDIUM").length,
    HARD: questions.filter((q) => q.difficulty === "HARD").length,
  };
  const drawnSum = Number(easyCount) + Number(mediumCount) + Number(hardCount);
  const drawnTotal = drawnSum > 0 ? drawnSum : questions.length;
  const maxNote = (drawnTotal * Number(pointsCorrect || 0)).toFixed(1);

  return (
    <div className="dashboard-layout">
      <Sidebar defaultRole="TEACHER" />

      <main className="dashboard-main">
        <div className="breadcrumb">
          <Link to="/teacher">Mes quiz</Link> /{" "}
          <span>{isEdit ? "Modifier le quiz" : "Nouveau quiz"}</span>
        </div>

        <h1 style={{ marginBottom: "0.25rem" }}>
          {isEdit ? "Modifier le quiz" : "Créer un quiz"}
        </h1>
        <p className="subtitle">
          Configurez le quiz, son barème et sa banque de questions.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state-card">Chargement du quiz...</div>
        ) : (
          <form onSubmit={handleSave} className="quiz-form-stack">
            <section className="panel-card">
              <h2>🎯 Informations générales</h2>
              <div className="form" style={{ marginTop: "1rem" }}>
                <label className="field">
                  <span>Titre du quiz</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex. Réseaux : OSI et TCP/IP"
                  />
                </label>

                <label className="field">
                  <span>Description</span>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Consignes et thèmes évalués..."
                  />
                </label>

                <div className="two-cols">
                  <label className="field">
                    <span>Durée (minutes)</span>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      required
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
                      required
                      value={networkGraceSeconds}
                      onChange={(e) => setNetworkGraceSeconds(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            </section>

            <section className="panel-card">
              <h2>⏱️ Tirage aléatoire et barème</h2>
              <p className="muted-text" style={{ margin: "0.35rem 0 1rem" }}>
                Laissez à 0 pour tirer toutes les questions de la banque.
              </p>

              <div className="three-cols">
                <label className="field">
                  <span>Faciles</span>
                  <input
                    type="number"
                    min={0}
                    value={easyCount}
                    onChange={(e) => setEasyCount(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Moyennes</span>
                  <input
                    type="number"
                    min={0}
                    value={mediumCount}
                    onChange={(e) => setMediumCount(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Difficiles</span>
                  <input
                    type="number"
                    min={0}
                    value={hardCount}
                    onChange={(e) => setHardCount(e.target.value)}
                  />
                </label>
              </div>

              <p className="bank-hint">
                Banque disponible : {bankStats.EASY} faciles, {bankStats.MEDIUM}{" "}
                moyennes, {bankStats.HARD} difficiles.
              </p>

              <div className="two-cols" style={{ marginTop: "1rem" }}>
                <label className="field">
                  <span>Points pour une bonne réponse</span>
                  <input
                    type="number"
                    step="0.25"
                    min={0.25}
                    required
                    value={pointsCorrect}
                    onChange={(e) => setPointsCorrect(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Pénalité pour une mauvaise réponse</span>
                  <input
                    type="number"
                    step="0.25"
                    min={0}
                    required
                    value={pointsWrong}
                    onChange={(e) => setPointsWrong(e.target.value)}
                  />
                </label>
              </div>

              <div className="summary-strip">
                <div>
                  <span className="muted-text">Note maximale</span>
                  <strong className="purple-text">{maxNote} points</strong>
                </div>
                <div>
                  <span className="muted-text">Questions tirées</span>
                  <strong className="purple-text">{drawnTotal}</strong>
                </div>
                <div>
                  <span className="muted-text">Durée</span>
                  <strong className="purple-text">{durationMinutes} min</strong>
                </div>
                <div>
                  <span className="muted-text">Barème</span>
                  <strong className="purple-text">
                    +{pointsCorrect} / -{pointsWrong}
                  </strong>
                </div>
              </div>
            </section>

            {isEdit && (
              <section className="panel-card">
                <h2>Importation de questions</h2>
                <p className="muted-text" style={{ margin: "0.35rem 0 1rem" }}>
                  Importez un fichier CSV ou JSON (les lignes invalides seront
                  ignorées avec un rapport détaillé) ou des questions tech Open
                  Trivia DB.
                </p>

                <div className="import-actions">
                  <label className="btn btn-outline">
                    {importing ? "Import en cours..." : "Importer CSV / JSON"}
                    <input
                      type="file"
                      accept=".csv,.json"
                      hidden
                      disabled={importing}
                      onChange={handleFileUpload}
                    />
                  </label>

                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={importing}
                    onClick={handleOpenTdbImport}
                  >
                    + 5 questions Open Trivia DB
                  </button>
                </div>

                {importReport && (
                  <div className="import-report">
                    <strong>
                      Rapport d&apos;importation : {importReport.imported_count}{" "}
                      importée(s) / {importReport.total_rows} ligne(s),{" "}
                      {importReport.rejected_count} rejetée(s)
                    </strong>
                    {importReport.errors.length > 0 && (
                      <ul>
                        {importReport.errors.map((err, i) => (
                          <li key={i}>
                            Ligne {err.row_number} : {err.reason}{" "}
                            {err.raw_preview && `(${err.raw_preview})`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            )}

            <section className="panel-card">
              <div className="panel-header">
                <h2>🧠 Banque de questions</h2>
                <span className="purple-text" style={{ fontWeight: 600 }}>
                  {questions.length} question(s)
                </span>
              </div>

              <div className="questions-editor-list">
                {questions.map((q, qIndex) => (
                  <div key={qIndex} className="question-editor-card">
                    <div className="question-editor-head">
                      <strong>Question {qIndex + 1}</strong>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => removeQuestion(qIndex)}
                        >
                          Supprimer
                        </button>
                      )}
                    </div>

                    <div className="form">
                      <label className="field">
                        <span>Énoncé</span>
                        <textarea
                          rows={2}
                          required
                          value={q.prompt}
                          onChange={(e) =>
                            updateQuestion(qIndex, { prompt: e.target.value })
                          }
                          placeholder="Saisissez la question..."
                        />
                      </label>

                      <label className="field">
                        <span>Niveau de difficulté</span>
                        <select
                          value={q.difficulty}
                          onChange={(e) =>
                            updateQuestion(qIndex, {
                              difficulty: e.target.value,
                            })
                          }
                        >
                          <option value="EASY">Facile</option>
                          <option value="MEDIUM">Moyen</option>
                          <option value="HARD">Difficile</option>
                        </select>
                      </label>

                      <div className="field">
                        <span>
                          Propositions de réponse · cochez la bonne réponse
                        </span>
                        <div className="choices-editor">
                          {q.choices.map((c, cIndex) => (
                            <div key={cIndex} className="choice-editor-row">
                              <input
                                type="radio"
                                name={`correct-${qIndex}`}
                                checked={c.is_correct}
                                onChange={() =>
                                  setCorrectChoice(qIndex, cIndex)
                                }
                                title="Bonne réponse"
                              />
                              <span className="choice-letter">
                                {LETTERS[cIndex]}
                              </span>
                              <input
                                type="text"
                                required={cIndex < 2}
                                value={c.label}
                                onChange={(e) =>
                                  updateChoiceLabel(
                                    qIndex,
                                    cIndex,
                                    e.target.value
                                  )
                                }
                                placeholder={`Proposition ${LETTERS[cIndex]}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                      <label className="field">
                        <span>
                          💡 Explication de la bonne réponse (optionnelle)
                        </span>
                        <input
                          type="text"
                          value={q.explanation || ""}
                          onChange={(e) =>
                            updateQuestion(qIndex, {
                              explanation: e.target.value,
                            })
                          }
                          placeholder="Affichée à l'étudiant uniquement après soumission..."
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-outline"
                style={{ marginTop: "1rem" }}
                onClick={() =>
                  setQuestions((prev) => [...prev, emptyQuestion()])
                }
              >
                + Ajouter une question
              </button>
            </section>

            <div className="form-actions-bar">
              <Link to="/teacher" className="btn btn-outline">
                Annuler
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? "Enregistrement..." : "Enregistrer le quiz"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
