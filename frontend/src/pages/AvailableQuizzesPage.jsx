import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { useAuth } from "../AuthContext";
import {
  ErrorMessage,
  LoadingSpinner,
  QuizCard,
  StudentLayout,
} from "../components/student";
import {
  getStudentQuizzes,
  shouldUseStudentMocks,
} from "../services/studentApi";

const STATUS_FILTERS = [
  { key: "ALL", label: "Tous" },
  { key: "AVAILABLE", label: "Disponibles" },
  { key: "UPCOMING", label: "À venir" },
  { key: "COMPLETED", label: "Terminés" },
];

export default function AvailableQuizzesPage() {
  const { isDemo } = useAuth();
  const useMock = shouldUseStudentMocks(isDemo);

  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getStudentQuizzes({ useMock });
      setQuizzes(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Impossible de charger la liste des quiz.");
    } finally {
      setLoading(false);
    }
  }, [useMock]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const filteredQuizzes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      const quizStatus =
        quiz.availability_status || (quiz.is_published ? "AVAILABLE" : "UPCOMING");
      const matchesStatus =
        statusFilter === "ALL" || quizStatus === statusFilter;
      const matchesSearch =
        !query ||
        quiz.title?.toLowerCase().includes(query) ||
        quiz.description?.toLowerCase().includes(query) ||
        quiz.teacher_name?.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [quizzes, search, statusFilter]);

  return (
    <StudentLayout
      title="Quiz disponibles"
      subtitle="Consultez les évaluations publiées et accédez aux consignes"
    >
      <div className="qa-filter-bar">
        <div className="qa-search-input-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par titre, description ou enseignant..."
            aria-label="Rechercher un quiz"
          />
        </div>

        <div className="qa-filter-chips" role="tablist" aria-label="Filtrer par statut">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === filter.key}
              className={`qa-chip ${statusFilter === filter.key ? "active" : ""}`}
              onClick={() => setStatusFilter(filter.key)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <ErrorMessage
        title="Impossible de charger les quiz"
        message={error}
        onRetry={loadQuizzes}
      />

      {loading ? (
        <div className="panel-card">
          <LoadingSpinner label="Chargement des quiz disponibles..." />
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <div className="empty-state-card">
          <BookOpen
            size={36}
            style={{ color: "var(--violet)", marginBottom: "0.75rem" }}
            aria-hidden="true"
          />
          <h2>Aucun quiz trouvé</h2>
          <p>
            {quizzes.length === 0
              ? "Aucun quiz n'est actuellement publié par vos enseignants."
              : "Essayez de modifier votre recherche ou vos filtres."}
          </p>
        </div>
      ) : (
        <section className="qa-quiz-grid" aria-label="Liste des quiz">
          {filteredQuizzes.map((quiz) => (
            <QuizCard key={quiz.id} quiz={quiz} />
          ))}
        </section>
      )}
    </StudentLayout>
  );
}
