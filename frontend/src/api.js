export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000";

const TOKEN_KEY = "quizarena_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Impossible de joindre le serveur. Vérifiez votre connexion ou patientez quelques secondes si le serveur démarre."
    );
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    let message = `Erreur serveur (${response.status}).`;
    if (data) {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail.map((e) => e.msg).join(" · ");
      } else if (data.message) {
        message = data.message;
      }
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

// --- Authentification ---
export function registerUser(payload) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser() {
  return apiRequest("/api/auth/me", { method: "GET" });
}

export function logoutUser() {
  return apiRequest("/api/auth/logout", { method: "POST" });
}

// --- Gestion des quiz (Enseignant) ---
export function getTeacherQuizzes(category = "") {
  const qs =
    category && category !== "ALL"
      ? `?${new URLSearchParams({ category }).toString()}`
      : "";
  return apiRequest(`/api/quizzes/teacher${qs}`, { method: "GET" });
}

export function getTeacherQuizDetail(quizId) {
  return apiRequest(`/api/quizzes/teacher/${quizId}`, { method: "GET" });
}

export function createQuiz(payload) {
  return apiRequest("/api/quizzes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateQuiz(quizId, payload) {
  return apiRequest(`/api/quizzes/${quizId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteQuiz(quizId) {
  return apiRequest(`/api/quizzes/${quizId}`, { method: "DELETE" });
}

export function togglePublishQuiz(quizId, isPublished) {
  return apiRequest(`/api/quizzes/${quizId}/publish`, {
    method: "PATCH",
    body: JSON.stringify({ is_published: isPublished }),
  });
}

export function importQuestionsFile(quizId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest(`/api/quizzes/${quizId}/import`, {
    method: "POST",
    body: formData,
  });
}

export function importOpenTdbQuestions(quizId, amount = 5, difficulty = "") {
  const params = new URLSearchParams({ amount: String(amount) });
  if (difficulty) params.set("difficulty", difficulty);
  return apiRequest(`/api/quizzes/${quizId}/import-opentdb?${params}`, {
    method: "POST",
  });
}

export function previewOpenTdbQuestions(amount = 5, difficulty = "") {
  const params = new URLSearchParams({ amount: String(amount) });
  if (difficulty) params.set("difficulty", difficulty);
  return apiRequest(`/api/quizzes/opentdb/preview?${params}`, {
    method: "GET",
  });
}

export function bulkAddQuizQuestions(quizId, questions) {
  return apiRequest(`/api/quizzes/${quizId}/questions/bulk`, {
    method: "POST",
    body: JSON.stringify(questions),
  });
}

// --- Passage des quiz, Résultats & Classement (Étudiant / Enseignant) ---
export function getAvailableQuizzes() {
  return apiRequest("/api/quizzes/available", { method: "GET" });
}

export function startQuizAttempt(quizId) {
  return apiRequest(`/api/attempts/start/${quizId}`, { method: "POST" });
}

export function submitQuizAttempt(attemptId, answers) {
  return apiRequest(`/api/attempts/${attemptId}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

export function getMyAttempts() {
  return apiRequest("/api/attempts/me", { method: "GET" });
}

export function getAttemptResult(attemptId) {
  return apiRequest(`/api/attempts/${attemptId}/result`, { method: "GET" });
}

export function getQuizLeaderboard(quizId) {
  return apiRequest(`/api/quizzes/${quizId}/leaderboard`, { method: "GET" });
}
