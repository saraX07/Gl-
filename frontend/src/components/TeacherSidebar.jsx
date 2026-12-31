import { useEffect, useState } from "react";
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
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    setIsOpen(false);
    await logout();
    navigate("/login");
  }

  const displayName = user?.full_name || "Enseignant";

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
    <>
      {/* Barre supérieure affichée uniquement sur tablette/mobile (<= 880px) */}
      <header className="teacher-mobile-topbar">
        <button
          type="button"
          className="teacher-menu-toggle"
          onClick={() => setIsOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={isOpen}
        >
          ☰
        </button>
        <Link to="/teacher/dashboard" className="teacher-mobile-brand">
          <span className="brand-icon">
            <BrandCapIcon />
          </span>
          <span className="brand-text">QuizArena</span>
        </Link>
        <div
          className="avatar-circle teacher-mobile-avatar"
          title={displayName}
        >
          {getInitials(displayName)}
        </div>
      </header>

      {isOpen && (
        <div
          className="teacher-sidebar-backdrop"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar teacher-sidebar ${isOpen ? "open" : ""}`}
        aria-label="Navigation enseignant"
      >
        <div className="teacher-sidebar-top">
          <Link
            to="/"
            className="sidebar-brand"
            onClick={() => setIsOpen(false)}
          >
            <span className="brand-icon">
              <BrandCapIcon />
            </span>
            <span className="brand-text">QuizArena</span>
          </Link>

          <button
            type="button"
            className="teacher-sidebar-close"
            onClick={() => setIsOpen(false)}
            aria-label="Fermer le menu"
          >
            ✕
          </button>
        </div>

        <div className="sidebar-user teacher-sidebar-user">
          <div className="avatar-circle">{getInitials(displayName)}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{displayName}</div>
            <div className="sidebar-user-role">Enseignant</div>
          </div>
        </div>

        <nav className="sidebar-nav teacher-sidebar-nav">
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
                onClick={() => setIsOpen(false)}
                className={`sidebar-item ${isActive ? "active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="teacher-sidebar-footer">
          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-item sidebar-logout teacher-sidebar-logout"
          >
            🚪 Se déconnecter
          </button>
        </div>
      </aside>
    </>
  );
}
