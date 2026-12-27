import axios from "axios";
import { API_BASE_URL, getStoredToken } from "../api";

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
    let message =
      "Impossible de joindre le serveur. Vérifiez votre connexion ou réessayez.";
    const status = error.response?.status;
    const data = error.response?.data;

    if (error.code === "ECONNABORTED") {
      message = "Le serveur met trop de temps à répondre. Veuillez réessayer.";
    } else if (error.response) {
      if (status === 401) {
        message =
          "Votre session a expiré ou vous n'êtes pas authentifié(e). Veuillez vous reconnecter.";
      } else if (status === 403) {
        message = "Accès refusé pour cette ressource.";
      } else if (status === 404) {
        message = "La ressource demandée est introuvable.";
      } else if (status === 422) {
        message = "Les données envoyées sont invalides.";
      } else {
        message = `Erreur serveur (${status}).`;
      }

      if (data) {
        if (typeof data.detail === "string" && data.detail.trim()) {
          message = data.detail;
        } else if (Array.isArray(data.detail) && data.detail.length > 0) {
          message = data.detail
            .map((item) => item.msg || String(item))
            .join(" · ");
        } else if (typeof data.message === "string" && data.message.trim()) {
          message = data.message;
        }
      }
    }

    const normalizedError = new Error(message);
    normalizedError.status = status;
    return Promise.reject(normalizedError);
  }
);

// --- Endpoints réels du Module Étudiant (FastAPI + Supabase PostgreSQL) ---

export async function getStudentDashboard() {
  const { data } = await studentHttp.get("/api/student/dashboard");
  return data;
}

export async function getStudentQuizzes() {
  const { data } = await studentHttp.get("/api/student/quizzes");
  return data;
}

export async function getStudentQuizDetail(quizId) {
  const { data } = await studentHttp.get(`/api/student/quizzes/${quizId}`);
  return data;
}

export async function startQuizAttempt(quizId) {
  const { data } = await studentHttp.post(`/api/quizzes/${quizId}/start`);
  return data;
}

export async function getAttempt(attemptId) {
  const { data } = await studentHttp.get(`/api/attempts/${attemptId}`);
  return data;
}

export async function saveAttemptAnswer(attemptId, payload) {
  const { data } = await studentHttp.put(
    `/api/attempts/${attemptId}/answers`,
    payload
  );
  return data;
}

export async function submitAttempt(attemptId, answers = []) {
  const { data } = await studentHttp.post(`/api/attempts/${attemptId}/submit`, {
    answers,
  });
  return data;
}

export async function getAttemptResult(attemptId) {
  const { data } = await studentHttp.get(`/api/attempts/${attemptId}/result`);
  return data;
}

export async function getStudentAttempts() {
  const { data } = await studentHttp.get("/api/attempts/me");
  return data;
}

export async function getQuizLeaderboard(quizId) {
  const { data } = await studentHttp.get(`/api/quizzes/${quizId}/leaderboard`);
  return data;
}
