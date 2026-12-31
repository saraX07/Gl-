import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  MinusCircle,
  TrendingUp,
  Trophy,
  XCircle,
} from "lucide-react";
import { useAuth } from "../AuthContext";
import { TrophyIllustration } from "../components/Illustrations";
import Sidebar from "../components/Sidebar";
import {
  ErrorMessage,
  LoadingSpinner,
  ProgressBar,
  ResultCard,
  StatCard,
  StudentLayout,
} from "../components/student";
import { getAttemptResult } from "../services/studentApi";

const DIFF_LABELS = {
  EASY: "Facile",
  MEDIUM: "Moyen",
  HARD: "Difficile",
};

function formatDuration(seconds = 0) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins} min ${String(secs).padStart(2, "0")} s`;
}

export default function AttemptResultPage() {
  const { attemptId } = useParams();
  const { user } = useAuth();
  const isTeacher = user?.role?.toLowerCase() === "teacher";

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAttemptResult(attemptId);
      setResult(data);
    } catch (err) {
      setError(err.message || "Impossible de charger le résultat.");
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadResult();
  }, [loadResult]);

  const normalizedStatus = (result?.status || "").toLowerCase();
  const isConfirmedSubmitted =
    result &&
    (normalizedStatus === "completed" || normalizedStatus === "submitted") &&
    result.results_available !== false;

  const percent = result?.success_percentage ?? 0;
  const wrongPenaltyAbs = Math.abs(Number(result?.points_wrong ?? 0));

  const backToResults = isTeacher ? "/teacher" : "/student/results";
  const leaderboardLink = isTeacher
    ? `/quizzes/${result?.quiz_id}/leaderboard`
    : `/student/leaderboard?quizId=${result?.quiz_id}`;

  const content = (
    <>
      <ErrorMessage
        title="Résultat indisponible"
        message={error}
        onRetry={loadResult}
      />

      {loading ? (
        <div className="panel-card">
          <LoadingSpinner label="Chargement des résultats et de la correction..." />
        </div>
      ) : result && !isConfirmedSubmitted ? (
        <div className="empty-state-card">
          <Lock
            size={36}
            style={{ color: "var(--violet)", marginBottom: "0.75rem" }}
            aria-hidden="true"
          />
          <h2>Correction non encore disponible</h2>
          <p>
            Les bonnes réponses et le score détaillé ne seront affichés
            qu&apos;une fois que le serveur aura confirmé la soumission de cette
            tentative.
          </p>
          {normalizedStatus === "in_progress" && (
            <div style={{ marginTop: "1.25rem" }}>
              <Link
                to={`/student/attempts/${result.attempt_id}`}
                className="btn btn-primary"
              >
                Reprendre le quiz
              </Link>
            </div>
          )}
        </div>
      ) : (
        result && (
          <>
            <section className="result-hero-banner">
              <div className="result-hero-left">
                <TrophyIllustration />
                <div>
                  <span className="quiz-badge">
                    {percent >= 75
                      ? "Excellente performance"
                      : percent >= 50
                        ? "Bon résultat"
                        : "Poursuivez vos efforts"}
                  </span>
                  <h2 style={{ fontSize: "1.6rem", marginTop: "0.45rem" }}>
                    {result.quiz_title}
                  </h2>
                  <p className="muted-text">
                    Corrigé côté serveur
                    {result.rank
                      ? ` · Classé(e) ${result.rank}e sur ${result.total_participants} participant(s)`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="big-score" style={{ textAlign: "right" }}>
                <div className="muted-text">Score final</div>
                <strong>{result.score}</strong>{" "}
                <span>/ {result.max_score}</span>
              </div>
            </section>

            <div className="qa-stats-grid">
              <StatCard
                icon={<TrendingUp size={22} />}
                label="Pourcentage"
                value={`${percent}%`}
                hint="Taux de réussite"
                tone="violet"
              />
              <StatCard
                icon={<CheckCircle2 size={22} />}
                label="Bonnes réponses"
                value={result.correct_count}
                hint={`sur ${result.total_questions} question(s)`}
                tone="green"
              />
              <StatCard
                icon={<XCircle size={22} />}
                label="Mauvaises réponses"
                value={result.wrong_count}
                hint={
                  wrongPenaltyAbs > 0
                    ? `-${wrongPenaltyAbs} pt / erreur`
                    : "Sans pénalité"
                }
                tone="pink"
              />
              <StatCard
                icon={<MinusCircle size={22} />}
                label="Sans réponse"
                value={result.blank_count}
                hint={`${result.points_unanswered ?? 0} pt`}
                tone="slate"
              />
            </div>

            <div className="result-top-grid">
              <section className="panel-card">
                <div className="panel-header">
                  <div className="qa-panel-title-group">
                    <Award size={18} aria-hidden="true" />
                    <h2>Synthèse de la tentative</h2>
                  </div>
                  <span className="qa-inline-meta muted-text">
                    <Clock size={14} aria-hidden="true" />
                    {formatDuration(result.elapsed_seconds)}
                  </span>
                </div>

                <ProgressBar
                  value={percent}
                  max={100}
                  label="Taux de réussite global"
                  tone={percent >= 50 ? "success" : "brand"}
                />

                <div className="bareme-rows" style={{ marginTop: "1.25rem" }}>
                  <div>
                    <span>
                      {result.correct_count} bonne(s) réponse(s) × +
                      {result.points_correct} pt
                    </span>
                    <strong style={{ color: "var(--success)" }}>
                      +
                      {(result.correct_count * result.points_correct).toFixed(
                        2
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>
                      {result.wrong_count} mauvaise(s) réponse(s) ×{" "}
                      {wrongPenaltyAbs > 0 ? `-${wrongPenaltyAbs}` : "0"} pt
                    </span>
                    <strong style={{ color: "var(--danger)" }}>
                      {wrongPenaltyAbs > 0 && result.wrong_count > 0
                        ? `-${(result.wrong_count * wrongPenaltyAbs).toFixed(2)}`
                        : "0.00"}
                    </strong>
                  </div>
                  <div>
                    <span>{result.blank_count} question(s) sans réponse</span>
                    <strong>0.00</strong>
                  </div>
                  <div className="bareme-total">
                    <strong>Total enregistré</strong>
                    <strong>
                      {result.score} / {result.max_score}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="panel-card">
                <h2>Performance par difficulté</h2>
                {Array.isArray(result.difficulty_breakdown) &&
                result.difficulty_breakdown.length > 0 ? (
                  <div
                    className="difficulty-bars"
                    style={{ marginTop: "1rem" }}
                  >
                    {result.difficulty_breakdown.map((item) => (
                      <ProgressBar
                        key={item.difficulty}
                        value={item.correct}
                        max={item.total || 1}
                        label={DIFF_LABELS[item.difficulty] || item.difficulty}
                        sublabel={`${item.correct}/${item.total}`}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="muted-text" style={{ marginTop: "0.75rem" }}>
                    Répartition par difficulté non disponible pour cette
                    tentative.
                  </p>
                )}
              </section>
            </div>

            <section className="panel-card" style={{ marginTop: "1.5rem" }}>
              <div className="panel-header">
                <h2>Correction détaillée</h2>
                <span className="muted-text">
                  {result.corrections?.length || 0} question(s)
                </span>
              </div>

              {!result.corrections || result.corrections.length === 0 ? (
                <p className="muted-text">
                  La correction détaillée n&apos;est pas disponible pour cette
                  tentative.
                </p>
              ) : (
                <div className="correction-list">
                  {result.corrections.map((item, idx) => (
                    <ResultCard
                      key={item.question_id}
                      correction={item}
                      index={idx}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )
      )}
    </>
  );

  if (isTeacher) {
    return (
      <div className="dashboard-layout">
        <Sidebar defaultRole="teacher" />
        <main className="dashboard-main">
          <div className="dashboard-header">
            <div>
              <h1>Résultat de la tentative</h1>
              <p className="subtitle">Détail corrigé côté serveur.</p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <Link to={backToResults} className="btn btn-outline">
                <ArrowLeft size={15} aria-hidden="true" />
                Retour
              </Link>
              {result?.quiz_id && (
                <Link to={leaderboardLink} className="btn btn-primary">
                  <Trophy size={15} aria-hidden="true" />
                  Classement
                </Link>
              )}
            </div>
          </div>
          {content}
        </main>
      </div>
    );
  }

  return (
    <StudentLayout
      title="Résultats du quiz"
      subtitle="Score final et correction détaillée confirmée par le serveur"
      actions={
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link to={backToResults} className="btn btn-outline btn-sm">
            <ArrowLeft size={14} aria-hidden="true" />
            Mes résultats
          </Link>
          {result?.quiz_id && (
            <Link to={leaderboardLink} className="btn btn-primary btn-sm">
              <Trophy size={14} aria-hidden="true" />
              Classement
            </Link>
          )}
        </div>
      }
    >
      {content}
    </StudentLayout>
  );
}
