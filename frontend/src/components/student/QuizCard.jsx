import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Trophy,
  User,
} from "lucide-react";

const STATUS_META = {
  AVAILABLE: { label: "Disponible", className: "available" },
  IN_PROGRESS: { label: "En cours", className: "in-progress" },
  UPCOMING: { label: "À venir", className: "upcoming" },
  COMPLETED: { label: "Terminé", className: "completed" },
};

function formatDate(dateString) {
  if (!dateString) return null;
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateString));
  } catch {
    return null;
  }
}

export default function QuizCard({ quiz, onStart }) {
  const statusKey =
    quiz.availability_status || (quiz.is_published ? "AVAILABLE" : "UPCOMING");
  const statusInfo = STATUS_META[statusKey] || STATUS_META.AVAILABLE;
  const questionCount = quiz.drawn_questions_count ?? quiz.question_count ?? 0;
  const wrongPenaltyAbs = Math.abs(Number(quiz.points_wrong ?? 0));
  const unansweredPts = Number(quiz.points_unanswered ?? 0);
  const opensAt = formatDate(quiz.opens_at);
  const isUpcoming = statusKey === "UPCOMING";

  return (
    <article className="qa-quiz-card">
      <div className="qa-quiz-card-top">
        <span className={`qa-status-badge ${statusInfo.className}`}>
          {statusInfo.label}
        </span>
        <span className="qa-scoring-pill" title="Barème par question">
          +{quiz.points_correct} /{" "}
          {wrongPenaltyAbs > 0 ? `-${wrongPenaltyAbs}` : "0"} / {unansweredPts}
        </span>
      </div>

      <h3 className="qa-quiz-title">{quiz.title}</h3>
      {quiz.description && (
        <p className="qa-quiz-desc">{quiz.description}</p>
      )}

      <div className="qa-quiz-meta-list">
        {quiz.teacher_name && (
          <div className="qa-quiz-meta-item">
            <User size={14} aria-hidden="true" />
            <span>{quiz.teacher_name}</span>
          </div>
        )}
        <div className="qa-quiz-meta-item">
          <Clock size={14} aria-hidden="true" />
          <span>{quiz.duration_minutes} min</span>
        </div>
        <div className="qa-quiz-meta-item">
          <HelpCircle size={14} aria-hidden="true" />
          <span>{questionCount} question(s)</span>
        </div>
      </div>

      {isUpcoming && opensAt && (
        <div className="qa-quiz-note">Ouverture prévue le {opensAt}</div>
      )}

      <div className="qa-quiz-card-actions">
        {statusKey === "COMPLETED" && quiz.last_attempt_id ? (
          <Link
            to={`/student/attempts/${quiz.last_attempt_id}/result`}
            className="btn btn-outline btn-full"
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            Voir mon résultat
          </Link>
        ) : isUpcoming ? (
          <button type="button" className="btn btn-outline btn-full" disabled>
            Bientôt disponible
          </button>
        ) : onStart ? (
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => onStart(quiz)}
          >
            <span>
              {statusKey === "IN_PROGRESS" ? "Reprendre le quiz" : "Commencer"}
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <Link
            to={`/student/quizzes/${quiz.id}/instructions`}
            className="btn btn-primary btn-full"
          >
            <span>
              {statusKey === "IN_PROGRESS" ? "Reprendre le quiz" : "Commencer"}
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}

        <Link
          to={`/student/leaderboard?quizId=${quiz.id}`}
          className="btn btn-outline btn-sm btn-full"
        >
          <Trophy size={14} aria-hidden="true" />
          Classement
        </Link>
      </div>
    </article>
  );
}
