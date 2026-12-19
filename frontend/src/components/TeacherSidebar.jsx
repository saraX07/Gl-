import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import "../styles/quizManagement.css";
import { BrandCapIcon } from "./Illustrations";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function TeacherSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const displayName = user?.full_name || "Dr Karim Haddad";

  const navItems = [
    {
      label: "📊 Tableau de bord",
      to: "/teacher/dashboard",
      matchPaths: ["/teacher", "/teacher/dashboard"],
    },
    { label: "📚 Gérer les quiz", to: "/teacher/quizzes", exact: true },
    { label: "🎯 Créer un quiz", to: "/teacher/quizzes/create", exact: true },
    {
      label: "❓ Ajouter des questions",
      to: "/teacher/questions",
      matchPrefix: "/questions",
    },
    {
      label: "📥 Importer des questions",
      to: "/teacher/import",
      matchPrefix: "/import",
    },
  ];

  return (
    <aside className="sidebar">
      <Link to="/" className="sidebar-brand">
        <span className="brand-icon">
          <BrandCapIcon />
        </span>
        <span className="brand-text">QuizArena</span>
      </Link>

      <div className="sidebar-user">
        <div className="avatar-circle">{getInitials(displayName)}</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{displayName}</div>
          <div className="sidebar-user-role">Enseignant</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const isActive = item.matchPaths
            ? item.matchPaths.includes(location.pathname)
            : item.matchPrefix
            ? location.pathname.includes(item.matchPrefix)
            : location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`sidebar-item ${isActive ? "active" : ""}`}
            >
              {item.label}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          className="sidebar-item sidebar-logout"
        >
          🚪 Se déconnecter
        </button>
      </nav>
    </aside>
  );
}
