import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { getQuizLeaderboard } from "../api";
import Sidebar from "../components/Sidebar";
import { DEMO_LEADERBOARD } from "../demoData";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function LeaderboardPage() {
  const { quizId } = useParams();
  const { user, isDemo } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || isDemo) {
      setData(DEMO_LEADERBOARD);
      setLoading(false);
      return;
    }
    getQuizLeaderboard(quizId)
      .then(setData)
      .catch((err) =>
        setError(err.message || "Impossible de charger le classement.")
      )
      .finally(() => setLoading(false));
  }, [quizId]);

  const backPath =
    user?.role?.toLowerCase() === "teacher" ? "/teacher" : "/student";

  const first = data?.entries?.[0];
  const second = data?.entries?.[1];
  const third = data?.entries?.[2];

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>🏆 Classement</h1>
            <p className="subtitle">
              {data
                ? `${data.quiz_title} · ${data.total_participants} participant(s)`
                : ""}
            </p>
          </div>
          <Link to={backPath} className="btn btn-outline">
            Retour au tableau de bord
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state-card">Chargement du classement...</div>
        ) : data && data.entries.length === 0 ? (
          <div className="empty-state-card">
            <h2>Aucun participant pour le moment</h2>
            <p>Le classement apparaîtra dès la première soumission.</p>
          </div>
        ) : (
          data && (
            <>
              {first && (
                <section className="podium-grid">
                  {second && (
                    <div className="podium-card silver">
                      <div className="podium-medal">🥈</div>
                      <div className="podium-avatar">
                        {getInitials(second.student_name)}
                      </div>
                      <div className="purple-text" style={{ fontWeight: 700 }}>
                        2e
                      </div>
                      <strong>{second.student_name}</strong>
                      <div className="podium-score">{second.score}</div>
                    </div>
                  )}

                  <div className="podium-card winner">
                    <div className="podium-medal">👑 🥇</div>
                    <div className="podium-avatar">
                      {getInitials(first.student_name)}
                    </div>
                    <div className="purple-text" style={{ fontWeight: 700 }}>
                      1er
                    </div>
                    <strong>{first.student_name}</strong>
                    <div className="podium-score">{first.score}</div>
                  </div>

                  {third && (
                    <div className="podium-card bronze">
                      <div className="podium-medal">🥉</div>
                      <div className="podium-avatar">
                        {getInitials(third.student_name)}
                      </div>
                      <div className="purple-text" style={{ fontWeight: 700 }}>
                        3e
                      </div>
                      <strong>{third.student_name}</strong>
                      <div className="podium-score">{third.score}</div>
                    </div>
                  )}
                </section>
              )}

              <section className="panel-card" style={{ marginTop: "1.5rem" }}>
                <div className="panel-header">
                  <h2>Classement complet</h2>
                  <span className="muted-text">
                    Moyenne : {data.average_score}
                  </span>
                </div>

                <table className="leaderboard-table">
                  <thead>
                    <tr>
                      <th>Position</th>
                      <th>Étudiant</th>
                      <th style={{ textAlign: "right" }}>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.entries.map((entry) => (
                      <tr key={entry.student_id}>
                        <td>
                          <span
                            className={`rank-badge ${
                              entry.rank <= 3 ? "top" : ""
                            }`}
                          >
                            {entry.rank}
                          </span>
                        </td>
                        <td>
                          <div className="table-student">
                            <span
                              className="purple-text"
                              style={{ fontWeight: 600 }}
                            >
                              {getInitials(entry.student_name)}
                            </span>
                            <span>{entry.student_name}</span>
                          </div>
                        </td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>
                          {entry.score} / {entry.max_score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          )
        )}
      </main>
    </div>
  );
}
