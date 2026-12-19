import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AddQuestionsPage from "./pages/AddQuestionsPage";
import AttemptResultPage from "./pages/AttemptResultPage";
import CreateQuizPage from "./pages/CreateQuizPage";
import ImportQuestionsPage from "./pages/ImportQuestionsPage";
import LandingPage from "./pages/LandingPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import LoginPage from "./pages/LoginPage";
import ManageQuizzesPage from "./pages/ManageQuizzesPage";
import QuizFormPage from "./pages/QuizFormPage";
import RegisterPage from "./pages/RegisterPage";
import StudentDashboardPage from "./pages/StudentDashboardPage";
import StudentResultsPage from "./pages/StudentResultsPage";
import TakeQuizPage from "./pages/TakeQuizPage";
import TeacherDashboardPage from "./pages/TeacherDashboardPage";
import TeacherOverviewPage from "./pages/TeacherOverviewPage";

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
        to={user.role === "TEACHER" ? "/teacher" : "/student"}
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
                <TeacherOverviewPage />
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
            path="/teacher/dashboard"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <TeacherOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <ManageQuizzesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes/create"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <CreateQuizPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes/:quizId/manage-edit"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <CreateQuizPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/questions"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <AddQuestionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes/:quizId/questions"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <AddQuestionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/import"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <ImportQuestionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quizzes/:quizId/import"
            element={
              <ProtectedRoute allowedRoles={["TEACHER"]}>
                <ImportQuestionsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={["STUDENT"]}>
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/results"
            element={
              <ProtectedRoute allowedRoles={["STUDENT"]}>
                <StudentResultsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/quizzes/:quizId/take"
            element={
              <ProtectedRoute allowedRoles={["STUDENT"]}>
                <TakeQuizPage />
              </ProtectedRoute>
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
