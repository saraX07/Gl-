import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

// Permet l'accès direct aux pages en mode aperçu si aucun utilisateur réel n'est connecté
const ALLOW_DIRECT_PREVIEW = true;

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

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackPath = user.role === "TEACHER" ? "/teacher" : "/student";
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}
