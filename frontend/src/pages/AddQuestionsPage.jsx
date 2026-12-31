import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import Sidebar from "../components/TeacherSidebar";
import {
  ALLOW_DEV_PREVIEW,
  fetchTeacherQuizDetail,
  fetchTeacherQuizzes,
  formatDifficultyLabel,
  getDifficultyBadgeClass,
  saveExistingQuiz,
} from "../services/quizStore";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function createEmptyQuestion(defaultPoints = 2) {
  return {
    id: null,
    localKey: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: "",
    difficulty: "MEDIUM",
    points: defaultPoints,
    explanation: "",
    choices: [
      { label: "", is_correct: true },
      { label: "", is_correct: false },
      { label: "", is_correct: false },
      { label: "", is_correct: false },
    ],
  };
}

export default function AddQuestionsPage() {
  const { quizId: routeQuizId } = useParams();
  const navigate = useNavigate();
  const { user, isDemo } = useAuth();
  const isRealSession = Boolean(user) && !isDemo;
  const isDevPreview = ALLOW_DEV_PREVIEW && Boolean(user) && isDemo;

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState(routeQuizId || "");
  const [quizDetail, setQuizDetail] = useState(null);
  const [questions, setQuestions] = useState([]);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorQuestionIndex, setErrorQuestionIndex] = useState(null);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!isRealSession) {
      setQuizzes([]);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    fetchTeacherQuizzes()
      .then((list) => {
        setQuizzes(list);
        if (!routeQuizId && list.length > 0) {
          setSelectedQuizId(String(list[0].id));
        } else if (routeQuizId) {
          setSelectedQuizId(String(routeQuizId));
        }
      })
      .catch((err) =>
        setError(err.message || "Impossible de charger vos quiz.")
      )
      .finally(() => setLoadingList(false));
  }, [routeQuizId, isRealSession]);

  useEffect(() => {
    if (!selectedQuizId || !isRealSession) return;
    let cancelled = false;
    setLoadingDetail(true);
    setError("");
    setFeedback("");
    setErrorQuestionIndex(null);
    setIsDirty(false);
    fetchTeacherQuizDetail(selectedQuizId)
      .then((detail) => {
        if (cancelled) return;
        setQuizDetail(detail);
        const mapped = (detail.questions || []).map((q, idx) => ({
          id: q.id || null,
          localKey: q.id || `q-${idx}`,
          prompt: q.prompt || "",
          difficulty: q.difficulty || "MEDIUM",
          points: Number(q.points ?? detail.points_correct ?? 2),
          explanation: q.explanation || "",
          choices:
            q.choices && q.choices.length >= 2
              ? q.choices.map((c) => ({
                  label: c.label || "",
                  is_correct: Boolean(c.is_correct),
                }))
              : createEmptyQuestion(detail.points_correct || 2).choices,
        }));
        setQuestions(
          mapped.length > 0
            ? mapped
            : [createEmptyQuestion(detail.points_correct || 2)]
        );
      })
      .catch((err) => {
        if (!cancelled)
          setError(err.message || "Impossible de charger ce quiz.");
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedQuizId, isRealSession]);

  if (!isRealSession && !isDevPreview) {
    return <Navigate to="/login" replace />;
  }

  function handleSelectQuiz(newId) {
    setSelectedQuizId(newId);
    if (newId) {
      navigate(`/teacher/quizzes/${newId}/questions`, { replace: true });
    }
  }

  function updateQuestion(qIndex, patch) {
    setIsDirty(true);
    setFeedback("");
    if (errorQuestionIndex === qIndex) {
      setErrorQuestionIndex(null);
      setError("");
    }
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, ...patch } : q))
    );
  }

  function updateChoiceLabel(qIndex, cIndex, label) {
    setIsDirty(true);
    setFeedback("");
    if (errorQuestionIndex === qIndex) {
      setErrorQuestionIndex(null);
      setError("");
    }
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
    setIsDirty(true);
    setFeedback("");
    if (errorQuestionIndex === qIndex) {
      setErrorQuestionIndex(null);
      setError("");
    }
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

  function addChoice(qIndex) {
    setIsDirty(true);
    setFeedback("");
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex || q.choices.length >= 6) return q;
        return {
          ...q,
          choices: [...q.choices, { label: "", is_correct: false }],
        };
      })
    );
  }

  function removeChoice(qIndex, cIndex) {
    setIsDirty(true);
    setFeedback("");
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex || q.choices.length <= 2) return q;
        const remaining = q.choices.filter((_, ci) => ci !== cIndex);
        if (!remaining.some((c) => c.is_correct)) {
          remaining[0] = { ...remaining[0], is_correct: true };
        }
        return { ...q, choices: remaining };
      })
    );
  }

  function removeQuestion(qIndex) {
    setIsDirty(true);
    setFeedback("");
    setErrorQuestionIndex(null);
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIndex));
  }

  function addQuestion() {
    setIsDirty(true);
    setFeedback("");
    setQuestions((prev) => [
      ...prev,
      createEmptyQuestion(quizDetail?.points_correct || 2),
    ]);
  }

  function reportValidationError(qIndex, message) {
    setError(message);
    setErrorQuestionIndex(qIndex);
    setTimeout(() => {
      const el = document.getElementById(`question-card-${qIndex}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 30);
  }

  async function handleSave(e) {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }
    setError("");
    setFeedback("");
    setErrorQuestionIndex(null);

    if (!quizDetail) {
      setError(
        "Aucun quiz sélectionné. Choisissez un quiz avant d'enregistrer."
      );
      return;
    }

    if (questions.length === 0) {
      setError("Ajoutez au moins une question avant d'enregistrer.");
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.prompt || q.prompt.trim().length < 3) {
        reportValidationError(
          i,
          `Question ${i + 1} : l'énoncé doit contenir au moins 3 caractères.`
        );
        return;
      }
      const nonEmpty = q.choices.filter((c) => c.label.trim().length > 0);
      if (nonEmpty.length < 2) {
        reportValidationError(
          i,
          `Question ${i + 1} : saisissez au moins 2 propositions de réponse non vides.`
        );
        return;
      }
      if (nonEmpty.filter((c) => c.is_correct).length !== 1) {
        reportValidationError(
          i,
          `Question ${i + 1} : sélectionnez exactement une bonne réponse parmi les propositions remplies.`
        );
        return;
      }
      const parsedPoints = Number(q.points);
      if (Number.isNaN(parsedPoints) || parsedPoints <= 0) {
        reportValidationError(
          i,
          `Question ${i + 1} : le nombre de points doit être un nombre positif.`
        );
        return;
      }
    }

    const totalPoints = questions.reduce(
      (sum, q) => sum + Number(q.points || 0),
      0
    );

    const formattedQuestions = questions.map((q) => ({
      ...(q.id ? { id: q.id } : {}),
      prompt: q.prompt.trim(),
      difficulty: q.difficulty,
      points: Number(q.points),
      explanation: q.explanation?.trim() || null,
      choices: q.choices
        .filter((c) => c.label.trim().length > 0)
        .map((c) => ({
          label: c.label.trim(),
          is_correct: Boolean(c.is_correct),
        })),
    }));

    setSaving(true);
    try {
      const saved = await saveExistingQuiz(quizDetail.id, {
        title: quizDetail.title,
        description: quizDetail.description || "",
        category: quizDetail.category || "Génie logiciel",
        duration_minutes: quizDetail.duration_minutes || 15,
        network_grace_seconds: quizDetail.network_grace_seconds ?? 15,
        points_correct: quizDetail.points_correct || 2,
        points_wrong: Math.abs(Number(quizDetail.points_wrong ?? 0.5)),
        easy_count: quizDetail.easy_count || 0,
        medium_count: quizDetail.medium_count || 0,
        hard_count: quizDetail.hard_count || 0,
        total_points: Number(totalPoints.toFixed(2)),
        questions: formattedQuestions,
      });

      setQuizDetail(saved);
      const savedQuestions = (saved.questions || formattedQuestions).map(
        (q, idx) => ({
          id: q.id || null,
          localKey: q.id || `q-${idx}-${Date.now()}`,
          prompt: q.prompt || "",
          difficulty: q.difficulty || "MEDIUM",
          points: Number(q.points ?? formattedQuestions[idx]?.points ?? 2),
          explanation: q.explanation || "",
          choices: (q.choices || []).map((c) => ({
            label: c.label || "",
            is_correct: Boolean(c.is_correct),
          })),
        })
      );
      setQuestions(savedQuestions);
      setQuizzes((prev) =>
        prev.map((q) =>
          String(q.id) === String(saved.id)
            ? {
                ...q,
                ...saved,
                bank_count: savedQuestions.length,
              }
            : q
        )
      );
      setIsDirty(false);
      setFeedback(
        `✅ ${savedQuestions.length} question(s) et modifications enregistrées avec succès (total : ${Number(
          totalPoints.toFixed(2)
        )} pts) !`
      );
    } catch (err) {
      setError(err.message || "Erreur lors de la sauvegarde des questions.");
    } finally {
      setSaving(false);
    }
  }

  const totalPoints = questions.reduce(
    (sum, q) => sum + (Number(q.points) || 0),
    0
  );
  const easyTotal = questions.filter((q) => q.difficulty === "EASY").length;
  const mediumTotal = questions.filter((q) => q.difficulty === "MEDIUM").length;
  const hardTotal = questions.filter((q) => q.difficulty === "HARD").length;

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <div className="breadcrumb">
          <Link to="/teacher/dashboard">Tableau de bord</Link> /{" "}
          <Link to="/teacher/quizzes">Gérer les quiz</Link> /{" "}
          <span>Ajouter des questions</span>
        </div>

        <div className="dashboard-header">
          <div>
            <h1>❓ Ajouter des questions</h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              Créez vos QCM, indiquez la bonne réponse et attribuez les points
              de chaque question.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={addQuestion}
          >
            + Ajouter une question
          </button>
        </div>

        {isDevPreview && (
          <div className="alert alert-info">
            Aperçu UI local actif : connectez-vous avec un compte enseignant
            réel pour charger et enregistrer vos questions dans Supabase.
          </div>
        )}

        {!loadingList && quizzes.length === 0 ? (
          <section className="empty-state-card">
            <h2>
              Vous n&apos;avez pas encore créé de quiz. Créez votre premier quiz
              !
            </h2>
            <p>
              Créez d&apos;abord un quiz pour pouvoir y ajouter des questions.
            </p>
            <Link
              to="/teacher/quizzes/create"
              className="btn btn-primary"
              style={{ marginTop: "1rem" }}
            >
              + Créer un quiz
            </Link>
          </section>
        ) : (
          <>
            <section className="panel-card quiz-picker-bar">
              <label className="field">
                <span>🎯 Quiz sélectionné</span>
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
                    className="step-tab-chip active"
                  >
                    2. Questions ({questions.length})
                  </Link>
                  <Link
                    to={`/teacher/quizzes/${selectedQuizId}/import`}
                    className="step-tab-chip"
                  >
                    3. Importer
                  </Link>
                </div>
              )}
            </section>

            {error && <div className="alert alert-error">{error}</div>}
            {feedback && <div className="alert alert-success">{feedback}</div>}

            {loadingDetail ? (
              <div className="empty-state-card">
                Chargement des questions du quiz...
              </div>
            ) : (
              <form
                onSubmit={handleSave}
                noValidate
                className="quiz-form-stack"
              >
                <section className="summary-strip" style={{ marginTop: 0 }}>
                  <div>
                    <span className="muted-text">Total questions</span>
                    <strong className="purple-text">{questions.length}</strong>
                  </div>
                  <div>
                    <span className="muted-text">Total des points</span>
                    <strong className="purple-text">
                      {Number(totalPoints.toFixed(2))} pts
                    </strong>
                  </div>
                  <div>
                    <span className="muted-text">Répartition</span>
                    <strong className="purple-text">
                      {easyTotal}F · {mediumTotal}M · {hardTotal}D
                    </strong>
                  </div>
                  <div>
                    <span className="muted-text">Statut</span>
                    <strong className="purple-text">
                      {quizDetail?.is_published ? "Publié" : "Brouillon"}
                    </strong>
                  </div>
                </section>

                <div className="questions-editor-list">
                  {questions.map((q, qIndex) => (
                    <section
                      key={q.localKey || q.id || qIndex}
                      id={`question-card-${qIndex}`}
                      className={`question-editor-card ${
                        errorQuestionIndex === qIndex ? "has-error" : ""
                      }`}
                    >
                      <div className="question-editor-head">
                        <div className="question-head-meta">
                          <span className="question-num-badge">
                            Question {qIndex + 1}
                          </span>
                          <span
                            className={getDifficultyBadgeClass(q.difficulty)}
                          >
                            {formatDifficultyLabel(q.difficulty)}
                          </span>
                          <span className="points-pill">
                            {q.points || 0} pt(s)
                          </span>
                        </div>
                        {questions.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => removeQuestion(qIndex)}
                          >
                            🗑️ Supprimer
                          </button>
                        )}
                      </div>

                      <div className="form">
                        <label className="field">
                          <span>Énoncé de la question</span>
                          <textarea
                            rows={2}
                            value={q.prompt}
                            onChange={(e) =>
                              updateQuestion(qIndex, { prompt: e.target.value })
                            }
                            placeholder="Ex. Quel protocole garantit la livraison fiable des paquets ?"
                          />
                        </label>

                        <div className="two-cols">
                          <label className="field">
                            <span>Difficulté</span>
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

                          <label className="field">
                            <span>⭐ Points attribués à cette question</span>
                            <input
                              type="number"
                              step="any"
                              min={0.25}
                              max={50}
                              value={q.points}
                              onChange={(e) =>
                                updateQuestion(qIndex, {
                                  points: e.target.value,
                                })
                              }
                            />
                          </label>
                        </div>

                        <div className="field">
                          <span>
                            Propositions de réponse · cochez la bonne réponse
                          </span>
                          <div className="choices-editor">
                            {q.choices.map((c, cIndex) => (
                              <div
                                key={cIndex}
                                className={`choice-editor-row ${
                                  c.is_correct ? "is-correct" : ""
                                }`}
                              >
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
                                  {LETTERS[cIndex] || cIndex + 1}
                                </span>
                                <input
                                  type="text"
                                  value={c.label}
                                  onChange={(e) =>
                                    updateChoiceLabel(
                                      qIndex,
                                      cIndex,
                                      e.target.value
                                    )
                                  }
                                  placeholder={`Proposition ${
                                    LETTERS[cIndex] || cIndex + 1
                                  }`}
                                />
                                {q.choices.length > 2 && (
                                  <button
                                    type="button"
                                    className="choice-remove-btn"
                                    onClick={() => removeChoice(qIndex, cIndex)}
                                    title="Supprimer ce choix"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                          {q.choices.length < 6 && (
                            <div style={{ marginTop: "0.4rem" }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => addChoice(qIndex)}
                              >
                                + Ajouter une proposition
                              </button>
                            </div>
                          )}
                        </div>

                        <label className="field">
                          <span>💡 Explication (optionnelle)</span>
                          <input
                            type="text"
                            value={q.explanation}
                            onChange={(e) =>
                              updateQuestion(qIndex, {
                                explanation: e.target.value,
                              })
                            }
                            placeholder="Affichée après soumission du quiz..."
                          />
                        </label>
                      </div>
                    </section>
                  ))}
                </div>

                {error && (
                  <div className="alert alert-error save-status-banner">
                    {error}
                  </div>
                )}
                {feedback && (
                  <div className="alert alert-success save-status-banner">
                    {feedback}
                  </div>
                )}
                {isDirty && !error && !feedback && (
                  <div className="alert alert-info save-status-banner">
                    💡 Modifications non enregistrées. Cliquez sur « Enregistrer
                    » pour sauvegarder vos changements.
                  </div>
                )}

                <div className="inline-add-bar">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={addQuestion}
                  >
                    + Ajouter une autre question
                  </button>

                  <div className="modal-actions">
                    <Link to="/teacher/quizzes" className="btn btn-outline">
                      Retour aux quiz
                    </Link>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={saving}
                    >
                      {saving
                        ? "Enregistrement..."
                        : `Enregistrer les ${questions.length} question(s)`}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
