import {
  bulkAddQuizQuestions,
  createQuiz,
  deleteQuiz,
  getTeacherQuizDetail,
  getTeacherQuizzes,
  importQuestionsFile,
  previewOpenTdbQuestions,
  togglePublishQuiz,
  updateQuiz,
} from "../api";

// Actif uniquement avec `npm run dev`. Automatiquement `false` après `npm run build`.
export const ALLOW_DEV_PREVIEW = Boolean(import.meta.env.DEV);

export const QUIZ_CATEGORIES = [
  { value: "Réseaux", label: "🌐 Réseaux" },
  { value: "Bases de données", label: "🗄️ Bases de données" },
  { value: "Algorithmique", label: "🧩 Algorithmique" },
  { value: "Génie logiciel", label: "⚙️ Génie logiciel" },
  { value: "Développement Web", label: "💻 Développement Web" },
  { value: "Systèmes d'exploitation", label: "🖥️ Systèmes d'exploitation" },
  { value: "Sécurité informatique", label: "🛡️ Sécurité informatique" },
  { value: "Intelligence Artificielle", label: "🤖 Intelligence Artificielle" },
  { value: "Autre", label: "📚 Autre" },
];

function computeTotalPoints(quiz) {
  const qs = Array.isArray(quiz.questions) ? quiz.questions : [];
  if (qs.length > 0) {
    return Number(
      qs
        .reduce(
          (sum, q) => sum + Number(q.points ?? quiz.points_correct ?? 2),
          0
        )
        .toFixed(2)
    );
  }
  const drawn =
    Number(quiz.easy_count || 0) +
      Number(quiz.medium_count || 0) +
      Number(quiz.hard_count || 0) ||
    Number(quiz.drawn_questions_count || 0) ||
    Number(quiz.bank_count || 0);
  return Number((drawn * Number(quiz.points_correct || 0)).toFixed(2));
}

function normalizeQuizFromApi(q) {
  return {
    ...q,
    category: q.category || "Génie logiciel",
    points_wrong: Math.abs(Number(q.points_wrong || 0)),
    total_points:
      typeof q.total_points === "number" && q.total_points > 0
        ? q.total_points
        : computeTotalPoints(q),
  };
}

function toApiPayload(payload) {
  return {
    title: payload.title.trim(),
    description: (payload.description || "").trim(),
    category: payload.category || "Génie logiciel",
    duration_minutes: Number(payload.duration_minutes || 15),
    network_grace_seconds: Number(payload.network_grace_seconds ?? 15),
    points_correct: Number(payload.points_correct || 2),
    // Convention Supabase : pénalité négative (ex. -0.5)
    points_wrong:
      Number(payload.points_wrong || 0) === 0
        ? 0
        : -Math.abs(Number(payload.points_wrong || 0)),
    total_points:
      payload.total_points !== undefined ? Number(payload.total_points) : null,
    easy_count: Number(payload.easy_count || 0),
    medium_count: Number(payload.medium_count || 0),
    hard_count: Number(payload.hard_count || 0),
    questions: (payload.questions || []).map((q) => ({
      ...(q.id ? { id: q.id } : {}),
      prompt: q.prompt.trim(),
      difficulty: q.difficulty || "MEDIUM",
      points:
        q.points !== undefined && q.points !== null
          ? Number(q.points)
          : Number(payload.points_correct || 2),
      explanation: q.explanation?.trim() || null,
      choices: (q.choices || []).map((c) => ({
        label: c.label.trim(),
        is_correct: Boolean(c.is_correct),
      })),
    })),
  };
}

export async function fetchTeacherQuizzes(category = "ALL") {
  const data = await getTeacherQuizzes(category);
  return Array.isArray(data) ? data.map(normalizeQuizFromApi) : [];
}

export async function fetchTeacherQuizDetail(quizId) {
  const data = await getTeacherQuizDetail(quizId);
  return {
    ...normalizeQuizFromApi(data),
    questions: (data.questions || []).map((q) => ({
      ...q,
      points: Number(q.points ?? data.points_correct ?? 2),
      explanation: q.explanation || "",
    })),
  };
}

export async function saveNewQuiz(payload) {
  const created = await createQuiz(toApiPayload(payload));
  return normalizeQuizFromApi(created);
}

export async function saveExistingQuiz(quizId, payload) {
  const updated = await updateQuiz(quizId, toApiPayload(payload));
  return normalizeQuizFromApi(updated);
}

export async function removeTeacherQuiz(quizId) {
  return deleteQuiz(quizId);
}

export async function setQuizPublishStatus(quizId, isPublished) {
  const updated = await togglePublishQuiz(quizId, isPublished);
  return normalizeQuizFromApi(updated);
}

export async function uploadQuestionsCsvOrJson(quizId, file) {
  return importQuestionsFile(quizId, file);
}

export async function fetchOpenTdbPreview(amount = 5, difficulty = "") {
  return previewOpenTdbQuestions(amount, difficulty);
}

export async function saveSelectedOpenTdbQuestions(quizId, questions) {
  return bulkAddQuizQuestions(quizId, questions);
}

export function formatDifficultyLabel(diff) {
  switch (String(diff || "").toUpperCase()) {
    case "EASY":
      return "Facile";
    case "HARD":
      return "Difficile";
    default:
      return "Moyen";
  }
}

export function getDifficultyBadgeClass(diff) {
  switch (String(diff || "").toUpperCase()) {
    case "EASY":
      return "diff-pill easy";
    case "HARD":
      return "diff-pill hard";
    default:
      return "diff-pill medium";
  }
}
