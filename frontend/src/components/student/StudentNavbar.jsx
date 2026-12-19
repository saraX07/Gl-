import { Menu, Sparkles } from "lucide-react";
import { useAuth } from "../../AuthContext";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ET";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function StudentNavbar({ title, subtitle, onMenuClick, actions }) {
  const { user, isDemo } = useAuth();
  const displayName = user?.full_name || "Étudiant";

  return (
    <header className="qa-navbar">
      <div className="qa-navbar-left">
        <button
          type="button"
          className="qa-menu-toggle"
          onClick={onMenuClick}
          aria-label="Ouvrir le menu de navigation"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <div className="qa-navbar-heading">
          {title && <h1>{title}</h1>}
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <div className="qa-navbar-right">
        {isDemo && (
          <span className="qa-demo-badge" title="Données simulées pour la Phase 1">
            <Sparkles size={13} aria-hidden="true" />
            Mode Aperçu (Mock)
          </span>
        )}
        {actions}
        <div className="qa-navbar-user">
          <div className="qa-navbar-avatar">{getInitials(displayName)}</div>
          <span className="qa-navbar-name">{displayName}</span>
        </div>
      </div>
    </header>
  );
}
