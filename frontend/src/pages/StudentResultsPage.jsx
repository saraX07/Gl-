import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { getMyAttempts } from "../api";
import Sidebar from "../components/Sidebar";
import { DEMO_ATTEMPTS_LIST } from "../demoData";

export default function StudentResultsPage() {
  const { user, isDemo } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || isDemo) {
      setAttempts(DEMO_ATTEMPTS_LIST);
      setLoading(false);
      return;
    }
    getMyAttempts()
      .then(setAttempts)
      .catch((err) => setError(err.message || "Erreur de chargement."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>⭐ Mes résultats</h1>
            <p className="subtitle">
              Historique de vos évaluations corrigées automatiquement.
            </p>
          </div>
          <Link to="/student" className="btn btn-outline">
            Retour au tableau de bord
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state-card">Chargement de vos résultats...</div>
        ) : attempts.length === 0 ? (
          <div className="empty-state-card">
            <h2>Aucun résultat enregistré</h2>
            <p>Passez votre premier quiz depuis votre tableau de bord.</p>
          </div>
        ) : (
          <section className="panel-card">
            <div className="quiz-list">
              {attempts.map((a) => (
                <div key={a.attempt_id} className="quiz-row">
                  <div>
                    <div className="quiz-row-title">{a.quiz_title}</div>
                    <div className="quiz-row-meta">
                      Score : {a.score} / {a.max_score}
                      {a.rank ? ` · ${a.rank}e sur ${a.total_participants}` : ""}
                    </div>
                  </div>
                  <div className="quiz-row-actions">
                    <Link
                      to={`/student/attempts/${a.attempt_id}/result`}
                      className="btn btn-outline btn-sm"
                    >
                      Détails
                    </Link>
                    <Link
                      to={`/quizzes/${a.quiz_id}/leaderboard`}
                      className="btn btn-primary btn-sm"
                    >
                      🏆 Classement
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
