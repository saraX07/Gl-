import { Link } from "react-router-dom";
import { BrandCapIcon, LandingIllustration } from "../components/Illustrations";

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="landing-brand">
          <span className="brand-badge-icon">
            <BrandCapIcon />
          </span>
          <span className="landing-brand-name">QuizArena</span>
        </Link>

        <div className="landing-nav-actions">
          <Link to="/login" className="btn btn-outline">
            Se connecter
          </Link>
          <Link to="/register" className="btn btn-primary">
            Créer un compte ✨
          </Link>
        </div>
      </header>

      <section className="landing-hero-card">
        <div>
          <span className="landing-pill">⭐ Bienvenue sur QuizArena ! 🎉</span>
          <h1 className="landing-title">QuizArena</h1>
          <p className="landing-tagline">Apprenez. Jouez. Progressez ! ✨</p>
          <p className="landing-desc">
            La plateforme d&apos;évaluations chronométrées pour les enseignants et
            les étudiants : correction automatique côté serveur, tirage aléatoire
            et classements en direct.
          </p>

          <div className="landing-cta-row">
            <Link to="/login" className="btn btn-primary">
              🚀 Commencer un quiz →
            </Link>
            <Link to="/register" className="btn btn-outline">
              Créer un compte
            </Link>
          </div>
        </div>

        <div>
          <LandingIllustration />
        </div>
      </section>

      <section className="landing-features-grid">
        <div className="feature-mini-card">
          <span className="stat-icon violet">⏱️</span>
          <h3>Chrono géré côté serveur</h3>
          <p className="muted-text">
            Soumission sécurisée avec contrôle du temps écoulé et de la marge
            réseau, sans triche possible.
          </p>
        </div>

        <div className="feature-mini-card">
          <span className="stat-icon pink">🧠</span>
          <h3>Tirage aléatoire par niveau</h3>
          <p className="muted-text">
            Questions faciles, moyennes et difficiles tirées au hasard et figées
            pendant toute la tentative.
          </p>
        </div>

        <div className="feature-mini-card">
          <span className="stat-icon amber">🏆</span>
          <h3>Barème & Classements</h3>
          <p className="muted-text">
            Correction instantanée selon le barème défini par l&apos;enseignant
            et podium pour chaque quiz.
          </p>
        </div>
      </section>
    </div>
  );
}
