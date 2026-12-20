import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

// Protection stricte activée : nécessite une connexion réelle (JWT + BDD)
const ALLOW_DIRECT_PREVIEW = false;

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <p>Vérification de votre session en cours...</p>
      </div>
    );
  }

  if (!user && ALLOW_DIRECT_PREVIEW) {
    return children;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const normalizedRole = user.role?.toLowerCase();
  const normalizedAllowed = allowedRoles?.map((r) => r.toLowerCase());

  if (normalizedAllowed && !normalizedAllowed.includes(normalizedRole)) {
    const fallbackPath = normalizedRole === "teacher" ? "/teacher" : "/student";
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}
