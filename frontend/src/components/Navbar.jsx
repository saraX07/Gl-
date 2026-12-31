import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const roleLabel =
    user?.role?.toLowerCase() === "teacher" ? "Enseignant" : "Étudiant";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          QuizArena
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <span className="user-badge">
                {user.full_name} ({roleLabel})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Connexion
              </Link>
              <Link to="/register" className="btn btn-primary">
                Inscription
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
