import { Award, Clock } from "lucide-react";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(dateString) {
  if (!dateString) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(dateString));
  } catch {
    return "—";
  }
}

function formatElapsed(seconds) {
  if (seconds === undefined || seconds === null) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins} min ${String(secs).padStart(2, "0")} s`;
}

export default function LeaderboardTable({ entries = [], currentStudentId }) {
  if (!entries.length) {
    return (
      <div className="qa-empty-inline">
        <p>Aucun résultat enregistré dans ce classement pour le moment.</p>
      </div>
    );
  }

  return (
    <div className="qa-table-responsive">
      <table className="leaderboard-table qa-leaderboard-table">
        <thead>
          <tr>
            <th>Rang</th>
            <th>Étudiant</th>
            <th className="text-right">Score</th>
            <th className="text-right">Pourcentage</th>
            <th className="text-right">Temps</th>
            <th className="text-right">Date</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => {
            const isCurrent =
              currentStudentId !== undefined &&
              currentStudentId !== null &&
              Number(entry.student_id) === Number(currentStudentId);
            const percentage =
              entry.percentage !== undefined && entry.percentage !== null
                ? entry.percentage
                : entry.max_score > 0
                ? Math.round((entry.score / entry.max_score) * 100)
                : 0;

            return (
              <tr
                key={`${entry.student_id}-${entry.rank}`}
                className={isCurrent ? "qa-current-row" : ""}
              >
                <td>
                  <span
                    className={`rank-badge ${entry.rank <= 3 ? "top" : ""}`}
                  >
                    {entry.rank === 1 ? (
                      <Award size={15} aria-hidden="true" />
                    ) : (
                      entry.rank
                    )}
                  </span>
                </td>
                <td>
                  <div className="table-student">
                    <span className="qa-mini-avatar">
                      {getInitials(entry.student_name)}
                    </span>
                    <span className="qa-student-name-cell">
                      {entry.student_name}
                      {isCurrent && (
                        <span className="qa-you-pill">Vous</span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="text-right qa-score-cell">
                  {entry.score} / {entry.max_score}
                </td>
                <td className="text-right">
                  <span className="qa-percent-pill">{percentage}%</span>
                </td>
                <td className="text-right qa-muted-cell">
                  <span className="qa-inline-meta">
                    <Clock size={13} aria-hidden="true" />
                    {formatElapsed(entry.elapsed_seconds)}
                  </span>
                </td>
                <td className="text-right qa-muted-cell">
                  {formatDate(entry.submitted_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
