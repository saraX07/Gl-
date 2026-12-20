import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import { StudentRouteGuard } from "./components/student";
import AttemptResultPage from "./pages/AttemptResultPage";
import AvailableQuizzesPage from "./pages/AvailableQuizzesPage";
import LandingPage from "./pages/LandingPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import LoginPage from "./pages/LoginPage";
import QuizFormPage from "./pages/QuizFormPage";
import QuizInstructionsPage from "./pages/QuizInstructionsPage";
import RegisterPage from "./pages/RegisterPage";
import StudentDashboardPage from "./pages/StudentDashboardPage";
import StudentLeaderboardPage from "./pages/StudentLeaderboardPage";
import StudentResultsPage from "./pages/StudentResultsPage";
import TakeQuizPage from "./pages/TakeQuizPage";
import TeacherDashboardPage from "./pages/TeacherDashboardPage";

function HomeView() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <p>Chargement de QuizArena...</p>
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={
          user.role?.toLowerCase() === "teacher"
            ? "/teacher"
            : "/student/dashboard"
        }
        replace
      />
    );
  }

  return <LandingPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeView />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/teacher"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <TeacherDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes/new"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <QuizFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes/:quizId/edit"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <QuizFormPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/student"
            element={<Navigate to="/student/dashboard" replace />}
          />
          <Route
            path="/student/dashboard"
            element={
              <StudentRouteGuard>
                <StudentDashboardPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/quizzes"
            element={
              <StudentRouteGuard>
                <AvailableQuizzesPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/quizzes/:quizId/instructions"
            element={
              <StudentRouteGuard>
                <QuizInstructionsPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/attempts/:attemptId"
            element={
              <StudentRouteGuard>
                <TakeQuizPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/quizzes/:quizId/take"
            element={
              <StudentRouteGuard>
                <TakeQuizPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/results"
            element={
              <StudentRouteGuard>
                <StudentResultsPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/leaderboard"
            element={
              <StudentRouteGuard>
                <StudentLeaderboardPage />
              </StudentRouteGuard>
            }
          />
          <Route
            path="/student/attempts/:attemptId/result"
            element={
              <ProtectedRoute allowedRoles={["STUDENT", "TEACHER"]}>
                <AttemptResultPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/quizzes/:quizId/leaderboard"
            element={
              <ProtectedRoute allowedRoles={["STUDENT", "TEACHER"]}>
                <LeaderboardPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
