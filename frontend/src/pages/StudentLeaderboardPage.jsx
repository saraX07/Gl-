import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, Trophy, Users } from "lucide-react";
import { useAuth } from "../AuthContext";
import {
  ErrorMessage,
  LeaderboardTable,
  LoadingSpinner,
  StatCard,
  StudentLayout,
} from "../components/student";
import {
  getQuizLeaderboard,
  getStudentQuizzes,
} from "../services/studentApi";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function StudentLeaderboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState(
    searchParams.get("quizId") || ""
  );
  const [leaderboard, setLeaderboard] = useState(null);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [error, setError] = useState("");

  const loadQuizzes = useCallback(async () => {
    setLoadingQuizzes(true);
    setError("");
    try {
      const list = await getStudentQuizzes();
      const items = Array.isArray(list) ? list : [];
      setQuizzes(items);

      const paramId = searchParams.get("quizId");
      if (paramId && items.some((q) => String(q.id) === String(paramId))) {
        setSelectedQuizId(String(paramId));
      } else if (items.length > 0) {
        setSelectedQuizId(String(items[0].id));
      } else {
        setSelectedQuizId("");
        setLeaderboard(null);
      }
    } catch (err) {
      setError(err.message || "Impossible de charger la liste des quiz.");
    } finally {
      setLoadingQuizzes(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const loadLeaderboard = useCallback(async () => {
    if (!selectedQuizId) return;
    setLoadingBoard(true);
    setError("");
    try {
      const data = await getQuizLeaderboard(selectedQuizId);
      setLeaderboard(data);
    } catch (err) {
      setError(err.message || "Impossible de charger le classement.");
      setLeaderboard(null);
    } finally {
      setLoadingBoard(false);
    }
  }, [selectedQuizId]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  function handleQuizChange(nextQuizId) {
    setSelectedQuizId(nextQuizId);
    setSearchParams(nextQuizId ? { quizId: nextQuizId } : {});
  }

  const entries = leaderboard?.entries || [];
  const currentStudentEntry = entries.find(
    (entry) => String(entry.student_id) === String(user?.id)
  );
  const first = entries[0];
  const second = entries[1];
  const third = entries[2];

  return (
    <StudentLayout
      title="Classement"
      subtitle="Consultez les meilleurs scores et votre position par quiz"
    >
      <div className="qa-quiz-selector-bar">
        <label className="qa-quiz-select-field">
          <span>Sélectionner un quiz :</span>
          <select
            value={selectedQuizId}
            onChange={(e) => handleQuizChange(e.target.value)}
            disabled={loadingQuizzes || quizzes.length === 0}
          >
            {quizzes.length === 0 && (
              <option value="">Aucun quiz disponible</option>
            )}
            {quizzes.map((quiz) => (
              <option key={quiz.id} value={String(quiz.id)}>
                {quiz.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ErrorMessage
        title="Chargement impossible"
        message={error}
        onRetry={selectedQuizId ? loadLeaderboard : loadQuizzes}
      />

      {loadingQuizzes || loadingBoard ? (
        <div className="panel-card">
          <LoadingSpinner label="Chargement du classement..." />
        </div>
      ) : quizzes.length === 0 ? (
        <div className="empty-state-card">
          <Trophy
            size={36}
            style={{ color: "var(--violet)", marginBottom: "0.75rem" }}
            aria-hidden="true"
          />
          <h2>Aucun quiz publié</h2>
          <p>
            Le classement s&apos;affichera dès qu&apos;un quiz sera publié par un
            enseignant.
          </p>
        </div>
      ) : leaderboard && entries.length === 0 ? (
        <div className="empty-state-card">
          <Trophy
            size={36}
            style={{ color: "var(--violet)", marginBottom: "0.75rem" }}
            aria-hidden="true"
          />
          <h2>Aucun classement disponible</h2>
          <p>
            Le classement apparaîtra dès que les premières tentatives auront été
            soumises pour ce quiz.
          </p>
        </div>
      ) : (
        leaderboard && (
          <>
            <div className="qa-stats-grid">
              <StatCard
                icon={<Users size={22} />}
                label="Participants"
                value={leaderboard.total_participants}
                hint={leaderboard.quiz_title}
                tone="violet"
              />
              <StatCard
                icon={<Award size={22} />}
                label="Score moyen"
                value={leaderboard.average_score}
                hint="Moyenne du quiz"
                tone="amber"
              />
              <StatCard
                icon={<Trophy size={22} />}
                label="Votre position"
                value={
                  currentStudentEntry
                    ? `${currentStudentEntry.rank}e / ${leaderboard.total_participants}`
                    : "Non classé(e)"
                }
                hint={
                  currentStudentEntry
                    ? `Score : ${currentStudentEntry.score} / ${currentStudentEntry.max_score}`
                    : "Passez ce quiz pour apparaître"
                }
                tone="pink"
              />
            </div>

            {currentStudentEntry && (
              <div className="qa-position-banner">
                <div>
                  <strong>
                    Votre classement actuel : {currentStudentEntry.rank}e place
                  </strong>
                  <p className="muted-text">
                    Score obtenu : {currentStudentEntry.score} /{" "}
                    {currentStudentEntry.max_score}
                    {currentStudentEntry.percentage !== undefined
                      ? ` (${currentStudentEntry.percentage}%)`
                      : ""}
                  </p>
                </div>
                <span className="qa-you-pill">
                  Top{" "}
                  {Math.max(
                    1,
                    Math.round(
                      (currentStudentEntry.rank /
                        Math.max(1, leaderboard.total_participants)) *
                        100
                    )
                  )}
                  %
                </span>
              </div>
            )}

            {first && (
              <section className="podium-grid" aria-label="Podium">
                {second ? (
                  <div className="podium-card silver">
                    <div className="podium-avatar">
                      {getInitials(second.student_name)}
                    </div>
                    <div className="purple-text" style={{ fontWeight: 700 }}>
                      2e
                    </div>
                    <strong>{second.student_name}</strong>
                    <div className="podium-score">
                      {second.score} / {second.max_score}
                    </div>
                  </div>
                ) : (
                  <div />
                )}

                <div className="podium-card winner">
                  <Trophy
                    size={26}
                    style={{ color: "#d97706" }}
                    aria-hidden="true"
                  />
                  <div className="podium-avatar">
                    {getInitials(first.student_name)}
                  </div>
                  <div className="purple-text" style={{ fontWeight: 800 }}>
                    1er
                  </div>
                  <strong>{first.student_name}</strong>
                  <div className="podium-score">
                    {first.score} / {first.max_score}
                  </div>
                </div>

                {third ? (
                  <div className="podium-card bronze">
                    <div className="podium-avatar">
                      {getInitials(third.student_name)}
                    </div>
                    <div className="purple-text" style={{ fontWeight: 700 }}>
                      3e
                    </div>
                    <strong>{third.student_name}</strong>
                    <div className="podium-score">
                      {third.score} / {third.max_score}
                    </div>
                  </div>
                ) : (
                  <div />
                )}
              </section>
            )}

            <section className="panel-card" style={{ marginTop: "1.5rem" }}>
              <div className="panel-header">
                <h2>Classement complet — {leaderboard.quiz_title}</h2>
                <span className="muted-text">
                  {leaderboard.total_participants} étudiant(s)
                </span>
              </div>

              <LeaderboardTable
                entries={entries}
                currentStudentId={user?.id}
              />
            </section>
          </>
        )
      )}
    </StudentLayout>
  );
}
