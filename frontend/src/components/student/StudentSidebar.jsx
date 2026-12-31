import { NavLink, useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Trophy,
  X,
} from "lucide-react";
import { useAuth } from "../../AuthContext";
import { BrandCapIcon } from "../Illustrations";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ET";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const NAV_ITEMS = [
  {
    label: "Tableau de bord",
    to: "/student/dashboard",
    matchPaths: ["/student", "/student/dashboard"],
    icon: LayoutDashboard,
  },
  {
    label: "Quiz disponibles",
    to: "/student/quizzes",
    matchPaths: ["/student/quizzes"],
    icon: BookOpen,
  },
  {
    label: "Mes résultats",
    to: "/student/results",
    matchPaths: ["/student/results", "/student/attempts"],
    icon: Award,
  },
  {
    label: "Classement",
    to: "/student/leaderboard",
    matchPaths: ["/student/leaderboard", "/quizzes"],
    icon: Trophy,
  },
];

export default function StudentSidebar({ isOpen = false, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const displayName = user?.full_name || "Étudiant";

  return (
    <>
      {isOpen && (
        <div
          className="qa-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar qa-student-sidebar ${isOpen ? "open" : ""}`}
        aria-label="Navigation étudiante"
      >
        <div className="qa-sidebar-top-row">
          <NavLink
            to="/student/dashboard"
            className="sidebar-brand"
            onClick={onClose}
          >
            <span className="brand-icon">
              <BrandCapIcon />
            </span>
            <span className="brand-text">QuizArena</span>
          </NavLink>

          <button
            type="button"
            className="qa-sidebar-close"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="avatar-circle">{getInitials(displayName)}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{displayName}</div>
            <div className="sidebar-user-role">Espace Étudiant</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/student/dashboard"}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-item qa-sidebar-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}

          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-item qa-sidebar-item sidebar-logout"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Se déconnecter</span>
          </button>
        </nav>
      </aside>
    </>
  );
}
