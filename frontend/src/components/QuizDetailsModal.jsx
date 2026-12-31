import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchTeacherQuizDetail,
  formatDifficultyLabel,
  getDifficultyBadgeClass,
} from "../services/quizStore";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export default function QuizDetailsModal({ quiz, onClose }) {
  const [detail, setDetail] = useState(quiz);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTeacherQuizDetail(quiz.id)
      .then((full) => {
        if (!cancelled) setDetail(full);
      })
      .catch(() => {
        if (!cancelled) setDetail(quiz);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [quiz]);

  if (!detail) return null;

  const questions = detail.questions || [];
  const totalPoints =
    typeof detail.total_points === "number" && detail.total_points > 0
      ? detail.total_points
      : questions.length * Number(detail.points_correct || 2);
  const wrongPenalty = Math.abs(Number(detail.points_wrong || 0));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-details-title"
      onClick={onClose}
    >
      <div
        className="modal-card modal-card-wide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-detail-head">
          <div>
            <div className="detail-badges-row">
              <span className="quiz-badge">
                📚 {detail.category || "Génie logiciel"}
              </span>
              <span
                className={`status-pill ${
                  detail.is_published ? "published" : "draft"
                }`}
              >
                {detail.is_published ? "✅ Publié" : "📝 Brouillon"}
              </span>
            </div>
            <h2 id="quiz-details-title" style={{ marginTop: "0.55rem" }}>
              {detail.title}
            </h2>
            {detail.description && (
              <p className="muted-text" style={{ marginTop: "0.25rem" }}>
                {detail.description}
              </p>
            )}
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="summary-strip" style={{ marginTop: "1rem" }}>
          <div>
            <span className="muted-text">Questions</span>
            <strong className="purple-text">
              {detail.bank_count ?? questions.length}
            </strong>
          </div>
          <div>
            <span className="muted-text">Durée</span>
            <strong className="purple-text">
              {detail.duration_minutes} min
            </strong>
          </div>
          <div>
            <span className="muted-text">Total points</span>
            <strong className="purple-text">{totalPoints} pts</strong>
          </div>
          <div>
            <span className="muted-text">Barème</span>
            <strong className="purple-text">
              +{detail.points_correct} / -{wrongPenalty}
            </strong>
          </div>
        </div>

        <div className="modal-questions-scroll">
          <div className="panel-header" style={{ marginBottom: "0.75rem" }}>
            <h3>Aperçu des questions</h3>
            <span className="muted-text">{questions.length} question(s)</span>
          </div>

          {loading ? (
            <p className="muted-text">Chargement des questions...</p>
          ) : questions.length === 0 ? (
            <div className="empty-inline-box">
              <p className="muted-text">
                Aucune question dans ce quiz pour le moment.
              </p>
              <Link
                to={`/teacher/quizzes/${detail.id}/questions`}
                className="btn btn-outline btn-sm"
                onClick={onClose}
              >
                ➕ Ajouter des questions
              </Link>
            </div>
          ) : (
            <div className="detail-questions-list">
              {questions.map((q, idx) => (
                <div key={q.id || idx} className="detail-question-item">
                  <div className="detail-question-top">
                    <strong>Question {idx + 1}</strong>
                    <div className="detail-badges-row">
                      <span className={getDifficultyBadgeClass(q.difficulty)}>
                        {formatDifficultyLabel(q.difficulty)}
                      </span>
                      <span className="points-pill">
                        {q.points ?? detail.points_correct ?? 2} pts
                      </span>
                    </div>
                  </div>
                  <p className="detail-question-prompt">{q.prompt}</p>
                  <div className="detail-choices-grid">
                    {(q.choices || []).map((c, cIdx) => (
                      <div
                        key={c.id || cIdx}
                        className={`detail-choice-chip ${
                          c.is_correct ? "correct" : ""
                        }`}
                      >
                        <span className="detail-choice-letter">
                          {LETTERS[cIdx] || cIdx + 1}
                        </span>
                        <span>{c.label}</span>
                        {c.is_correct && <span className="check-mark">✓</span>}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <p className="detail-explanation">💡 {q.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="modal-actions modal-actions-spread">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Fermer
          </button>
          <div className="modal-actions-right">
            <Link
              to={`/quizzes/${detail.id}/leaderboard`}
              className="btn btn-outline btn-sm"
              onClick={onClose}
            >
              🏆 Classement
            </Link>
            <Link
              to={`/teacher/quizzes/${detail.id}/import`}
              className="btn btn-outline btn-sm"
              onClick={onClose}
            >
              📥 Importer
            </Link>
            <Link
              to={`/teacher/quizzes/${detail.id}/questions`}
              className="btn btn-outline btn-sm"
              onClick={onClose}
            >
              ❓ Questions
            </Link>
            <Link
              to={`/teacher/quizzes/${detail.id}/manage-edit`}
              className="btn btn-primary btn-sm"
              onClick={onClose}
            >
              ✏️ Modifier
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
