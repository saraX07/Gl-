import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { getAttemptResult } from "../api";
import { TrophyIllustration } from "../components/Illustrations";
import Sidebar from "../components/Sidebar";
import { DEMO_RESULT } from "../demoData";

const DIFF_LABELS = {
  EASY: "Facile",
  MEDIUM: "Moyen",
  HARD: "Difficile",
};

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins} min ${secs} s`;
}

export default function AttemptResultPage() {
  const { attemptId } = useParams();
  const { user, isDemo } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || isDemo) {
      setResult(DEMO_RESULT);
      setLoading(false);
      return;
    }
    getAttemptResult(attemptId)
      .then(setResult)
      .catch((err) => setError(err.message || "Impossible de charger le résultat."))
      .finally(() => setLoading(false));
  }, [attemptId]);

  const percent =
    result && result.success_percentage !== undefined
      ? result.success_percentage
      : result && result.total_questions > 0
      ? Math.round((result.correct_count / result.total_questions) * 100)
      : 0;

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        {loading ? (
          <div className="empty-state-card">Chargement des résultats...</div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : (
          <>
            <div className="dashboard-header">
              <div>
                <div className="breadcrumb">
                  <Link to="/student/results">Mes résultats</Link> /{" "}
                  <span>{result.quiz_title}</span>
                </div>
                <h1>🎉 Résultats du quiz</h1>
                <p className="subtitle">
                  Corrigé automatiquement côté serveur.
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <Link to="/student" className="btn btn-outline">
                  Retour au tableau de bord
                </Link>
                <Link
                  to={`/quizzes/${result.quiz_id}/leaderboard`}
                  className="btn btn-primary"
                >
                  Voir le classement
                </Link>
              </div>
            </div>

            <section className="result-hero-banner">
              <div className="result-hero-left">
                <TrophyIllustration />
                <div>
                  <span className="quiz-badge">
                    {percent >= 75
                      ? "Excellent ! ⭐"
                      : percent >= 50
                      ? "Bien joué ! 👏"
                      : "Continuez vos efforts ! 💪"}
                  </span>
                  <h2 style={{ fontSize: "1.65rem", marginTop: "0.45rem" }}>
                    🎉 Félicitations !
                  </h2>
                  <p className="muted-text">
                    Vous avez terminé « {result.quiz_title} » avec succès.
                  </p>
                </div>
              </div>

              <div className="big-score" style={{ textAlign: "right" }}>
                <div className="muted-text">🏆 Score obtenu</div>
                <strong>{result.score}</strong>{" "}
                <span>/ {result.max_score}</span>
              </div>
            </section>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-icon amber">🏆</span>
                <div>
                  <div className="stat-value">
                    {result.score} / {result.max_score}
                  </div>
                  <div className="stat-label">Score obtenu</div>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon green">📊</span>
                <div>
                  <div className="stat-value">
                    <span style={{ color: "#16a34a" }}>
                      {result.correct_count}
                    </span>{" "}
                    /{" "}
                    <span style={{ color: "#dc2626" }}>
                      {result.wrong_count}
                    </span>
                  </div>
                  <div className="stat-label">
                    Bonnes / mauvaises réponses ({result.blank_count} sans rép.)
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-icon violet">📈</span>
                <div>
                  <div className="stat-value">{percent}%</div>
                  <div className="stat-label">Pourcentage de réussite</div>
                </div>
              </div>
            </div>

            <div className="result-top-grid">
              <section className="panel-card">
                <div className="muted-text">📈 Pourcentage de réussite</div>
                <div className="big-score">
                  <strong>{percent}%</strong>
                </div>
                <div className="preview-bar" style={{ margin: "0.85rem 0" }}>
                  <div
                    className="preview-bar-fill"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                {result.rank && (
                  <div className="purple-text" style={{ fontWeight: 700 }}>
                    🏆 {result.rank}e sur {result.total_participants} participant(s)
                  </div>
                )}
              </section>

              <div className="result-mini-grid">
                <div className="stat-card">
                  <div className="muted-text">✅ Bonnes réponses</div>
                  <div className="stat-value" style={{ color: "#16a34a" }}>
                    {result.correct_count}
                  </div>
                  <div className="muted-text">
                    sur {result.total_questions} questions
                  </div>
                </div>
                <div className="stat-card">
                  <div className="muted-text">❌ Mauvaises réponses</div>
                  <div className="stat-value" style={{ color: "#dc2626" }}>
                    {result.wrong_count}
                  </div>
                  <div className="muted-text">
                    -{result.points_wrong} pt / erreur
                  </div>
                </div>
                <div className="stat-card">
                  <div className="muted-text">⚪ Sans réponse</div>
                  <div className="stat-value">{result.blank_count}</div>
                  <div className="muted-text">0 point</div>
                </div>
                <div className="stat-card">
                  <div className="muted-text">⏱️ Temps utilisé</div>
                  <div className="stat-value">
                    {formatDuration(result.elapsed_seconds)}
                  </div>
                  <div className="muted-text">
                    sur {result.duration_minutes} min
                  </div>
                </div>
              </div>
            </div>

            <div className="result-top-grid" style={{ marginTop: "1.5rem" }}>
              <section className="panel-card">
                <h2>Barème appliqué</h2>
                <p className="muted-text" style={{ margin: "0.35rem 0 1rem" }}>
                  +{result.points_correct} pt par bonne réponse, -
                  {result.points_wrong} pt par mauvaise réponse.
                </p>
                <div className="bareme-rows">
                  <div>
                    <span>
                      {result.correct_count} bonne(s) réponse(s) ×{" "}
                      {result.points_correct}
                    </span>
                    <strong style={{ color: "#16a34a" }}>
                      +{(result.correct_count * result.points_correct).toFixed(2)}
                    </strong>
                  </div>
                  <div>
                    <span>
                      {result.wrong_count} mauvaise(s) réponse(s) × -
                      {result.points_wrong}
                    </span>
                    <strong style={{ color: "#dc2626" }}>
                      -{(result.wrong_count * result.points_wrong).toFixed(2)}
                    </strong>
                  </div>
                  <div>
                    <span>{result.blank_count} question(s) sans réponse</span>
                    <strong>0</strong>
                  </div>
                  <div className="bareme-total">
                    <strong>Total</strong>
                    <strong>
                      {result.score} / {result.max_score}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="panel-card">
                <h2>Par niveau de difficulté</h2>
                <div className="difficulty-bars" style={{ marginTop: "1rem" }}>
                  {result.difficulty_breakdown.map((item) => {
                    const pct =
                      item.total > 0 ? (item.correct / item.total) * 100 : 0;
                    return (
                      <div key={item.difficulty} className="diff-bar-row">
                        <span style={{ width: "80px", fontWeight: 600 }}>
                          {DIFF_LABELS[item.difficulty] || item.difficulty}
                        </span>
                        <div className="preview-bar" style={{ flex: 1 }}>
                          <div
                            className="preview-bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span style={{ fontWeight: 600 }}>
                          {item.correct}/{item.total}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
            <section className="panel-card" style={{ marginTop: "1.5rem" }}>
              <div className="panel-header">
                <h2>📝 Correction détaillée des questions</h2>
                <span className="muted-text">
                  {result.corrections?.length || 0} question(s) corrigée(s)
                </span>
              </div>

              {!result.corrections || result.corrections.length === 0 ? (
                <p className="muted-text">
                  La correction détaillée n&apos;est pas disponible pour cette
                  tentative.
                </p>
              ) : (
                <div className="correction-list">
                  {result.corrections.map((item, idx) => {
                    const isBlank = !item.selected_choice_label;
                    return (
                      <div key={item.question_id} className="correction-card">
                        <div className="correction-card-head">
                          <span className="quiz-badge">
                            Question {idx + 1} ·{" "}
                            {DIFF_LABELS[item.difficulty] || item.difficulty}
                          </span>
                          <span
                            className={`status-pill ${
                              item.is_correct ? "published" : "draft"
                            }`}
                          >
                            {item.points_awarded > 0
                              ? `+${item.points_awarded} pt`
                              : `${item.points_awarded} pt`}
                          </span>
                        </div>

                        <h3 className="correction-prompt">🔹 {item.prompt}</h3>

                        <div className="correction-answers">
                          <div className="correction-box correct">
                            <span className="correction-label">
                              {item.is_correct
                                ? "✅ Bonne réponse (votre réponse)"
                                : "✅ Bonne réponse"}
                            </span>
                            <strong>{item.correct_choice_label}</strong>
                          </div>

                          {!item.is_correct && (
                            <div
                              className={`correction-box ${
                                isBlank ? "blank" : "wrong"
                              }`}
                            >
                              <span className="correction-label">
                                {isBlank
                                  ? "⚪ Votre réponse"
                                  : "❌ Votre réponse"}
                              </span>
                              <strong>
                                {item.selected_choice_label ||
                                  "Aucune réponse sélectionnée"}
                              </strong>
                            </div>
                          )}
                        </div>

                        {item.explanation && (
                          <div className="correction-explanation">
                            <strong>💡 Explication :</strong>{" "}
                            <span>{item.explanation}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
