import { Navigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import LoadingSpinner from "./LoadingSpinner";

// Protection stricte des pages réservées aux étudiants authentifiés.
export default function StudentRouteGuard({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <LoadingSpinner label="Vérification de votre session étudiante..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "STUDENT") {
    const fallback = user.role === "TEACHER" ? "/teacher" : "/login";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
