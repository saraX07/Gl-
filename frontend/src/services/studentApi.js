import axios from "axios";
import { API_BASE_URL, getStoredToken } from "../api";
import {
  MOCK_ATTEMPTS_LIST,
  MOCK_DASHBOARD,
  MOCK_QUIZZES,
  createMockActiveAttempt,
  getMockLeaderboard,
  getMockResult,
} from "../data/studentMockData";

// Instance Axios centralisée réutilisant l'URL et le jeton JWT existants.
export const studentHttp = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

studentHttp.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

studentHttp.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = "Impossible de joindre le serveur. Vérifiez votre connexion.";
    const status = error.response?.status;
    const data = error.response?.data;

    if (error.response) {
      message = `Erreur serveur (${status}).`;
      if (data) {
        if (typeof data.detail === "string") {
          message = data.detail;
        } else if (Array.isArray(data.detail) && data.detail.length > 0) {
          message = data.detail.map((item) => item.msg || String(item)).join(" · ");
        } else if (data.message) {
          message = data.message;
        }
      }
    }

    const normalizedError = new Error(message);
    normalizedError.status = status;
    return Promise.reject(normalizedError);
  }
);

// En Phase 1, le mode mock s'active automatiquement si VITE_USE_MOCKS=true ou si l'utilisateur est en mode démo.
export function shouldUseStudentMocks(isDemo = false) {
  return isDemo || import.meta.env.VITE_USE_MOCKS === "true";
}

function wait(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Stockage temporaire de démonstration uniquement (sans aucune clé de réponse).
const MOCK_ATTEMPT_PREFIX = "quizarena_mock_attempt_";

function readMockAttempt(attemptId) {
  try {
    const raw = sessionStorage.getItem(`${MOCK_ATTEMPT_PREFIX}${attemptId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeMockAttempt(attempt) {
  try {
    sessionStorage.setItem(
      `${MOCK_ATTEMPT_PREFIX}${attempt.attempt_id}`,
      JSON.stringify(attempt)
    );
  } catch {
    // Ignore les erreurs de quota sessionStorage
  }
}

function clearMockAttempt(attemptId) {
  try {
    sessionStorage.removeItem(`${MOCK_ATTEMPT_PREFIX}${attemptId}`);
  } catch {
    // Ignore
  }
}

// --- Endpoints du Module Étudiant ---

export async function getStudentDashboard({ useMock = false } = {}) {
  if (useMock) {
    await wait();
    return MOCK_DASHBOARD;
  }
  const { data } = await studentHttp.get("/api/student/dashboard");
  return data;
}

export async function getStudentQuizzes({ useMock = false } = {}) {
  if (useMock) {
    await wait();
    return MOCK_QUIZZES;
  }
  const { data } = await studentHttp.get("/api/student/quizzes");
  return data;
}

export async function getStudentQuizDetail(quizId, { useMock = false } = {}) {
  if (useMock) {
    await wait();
    const quiz = MOCK_QUIZZES.find((q) => q.id === Number(quizId));
    if (!quiz) {
      const error = new Error("Quiz introuvable.");
      error.status = 404;
      throw error;
    }
    return quiz;
  }
  const { data } = await studentHttp.get(`/api/student/quizzes/${quizId}`);
  return data;
}

export async function startQuizAttempt(quizId, { useMock = false } = {}) {
  if (useMock) {
    await wait(280);
    const quiz = MOCK_QUIZZES.find((q) => q.id === Number(quizId));
    if (!quiz) {
      const error = new Error("Quiz introuvable.");
      error.status = 404;
      throw error;
    }
    if (quiz.availability_status === "UPCOMING") {
      const error = new Error("Ce quiz n'est pas encore ouvert.");
      error.status = 400;
      throw error;
    }
    const attemptId = 100 + Number(quizId);
    const existing = readMockAttempt(attemptId);
    if (existing && new Date(existing.expires_at).getTime() > Date.now()) {
      const remaining = Math.max(
        0,
        Math.floor((new Date(existing.expires_at).getTime() - Date.now()) / 1000)
      );
      return { ...existing, remaining_seconds: remaining };
    }
    const created = createMockActiveAttempt(quizId, attemptId);
    writeMockAttempt(created);
    return created;
  }
  const { data } = await studentHttp.post(`/api/quizzes/${quizId}/start`);
  return data;
}

export async function getAttempt(attemptId, { useMock = false } = {}) {
  if (useMock) {
    await wait();
    const existing = readMockAttempt(attemptId);
    if (existing) {
      const remaining = Math.max(
        0,
        Math.floor((new Date(existing.expires_at).getTime() - Date.now()) / 1000)
      );
      return { ...existing, remaining_seconds: remaining };
    }
    const derivedQuizId = Number(attemptId) > 100 ? Number(attemptId) - 100 : 1;
    const created = createMockActiveAttempt(derivedQuizId, attemptId);
    writeMockAttempt(created);
    return created;
  }
  const { data } = await studentHttp.get(`/api/attempts/${attemptId}`);
  return data;
}

export async function saveAttemptAnswer(
  attemptId,
  payload,
  { useMock = false } = {}
) {
  if (useMock) {
    const existing = readMockAttempt(attemptId);
    if (existing) {
      const saved = Array.isArray(existing.saved_answers)
        ? existing.saved_answers.filter(
            (a) => a.question_id !== payload.question_id
          )
        : [];
      saved.push({
        question_id: payload.question_id,
        selected_choice_id: payload.selected_choice_id,
      });
      writeMockAttempt({ ...existing, saved_answers: saved });
    }
    return {
      attempt_id: Number(attemptId),
      question_id: payload.question_id,
      selected_choice_id: payload.selected_choice_id,
      saved: true,
    };
  }
  const { data } = await studentHttp.put(
    `/api/attempts/${attemptId}/answers`,
    payload
  );
  return data;
}

export async function submitAttempt(
  attemptId,
  answers = [],
  { useMock = false } = {}
) {
  if (useMock) {
    await wait(350);
    clearMockAttempt(attemptId);
    return {
      ...getMockResult(1),
      attempt_id: Number(attemptId) || 1,
      status: "SUBMITTED",
      results_available: true,
    };
  }
  const { data } = await studentHttp.post(`/api/attempts/${attemptId}/submit`, {
    answers,
  });
  return data;
}

export async function getAttemptResult(attemptId, { useMock = false } = {}) {
  if (useMock) {
    await wait();
    return getMockResult(attemptId);
  }
  const { data } = await studentHttp.get(`/api/attempts/${attemptId}/result`);
  return data;
}

export async function getStudentAttempts({ useMock = false } = {}) {
  if (useMock) {
    await wait();
    return MOCK_ATTEMPTS_LIST;
  }
  const { data } = await studentHttp.get("/api/attempts/me");
  return data;
}

export async function getQuizLeaderboard(quizId, { useMock = false } = {}) {
  if (useMock) {
    await wait();
    return getMockLeaderboard(quizId);
  }
  const { data } = await studentHttp.get(`/api/quizzes/${quizId}/leaderboard`);
  return data;
}
