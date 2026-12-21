import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { BrandCapIcon } from "../components/Illustrations";

export default function LoginPage() {
  const { login, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretCode, setSecretCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    setSlowNotice(false);

    const timer = setTimeout(() => setSlowNotice(true), 3000);

    try {
      const user = await login({
        email,
        password,
        secret_code: secretCode.trim() || null,
      });
      navigate(
        user.role?.toLowerCase() === "teacher" ? "/teacher" : "/student"
      );
    } catch (err) {
      setError(
        err.message ||
          "Email ou mot de passe incorrect. Vérifiez vos informations puis réessayez."
      );
    } finally {
      clearTimeout(timer);
      setSubmitting(false);
      setSlowNotice(false);
    }
  }

  return (
    <div className="auth-page-shell">
      <div className="auth-card-container">
        <aside className="auth-hero">
          <div className="hero-brand">
            <span className="brand-icon">
              <BrandCapIcon />
            </span>
            <span className="hero-brand-name">QuizArena</span>
          </div>

          <div className="auth-hero-center">
            <div className="auth-hero-cap">
              <BrandCapIcon />
            </div>
            <h2 className="hero-title">Apprenez. Jouez. Progressez ! ✨</h2>
            <p className="hero-subtitle">
              Relevez des défis chronométrés et grimpez dans le classement en
              temps réel.
            </p>
            <div className="hero-pills">
              <span className="hero-pill">⏱️ Chrono serveur</span>
              <span className="hero-pill">🧠 Tirage aléatoire</span>
              <span className="hero-pill">🏆 Podium & Stats</span>
            </div>
          </div>

          <div className="hero-footer">Projet GL · QuizArena</div>
        </aside>

        <main className="auth-main">
          <div className="auth-tabs">
            <Link to="/login" className="auth-tab active">
              Connexion
            </Link>
            <Link to="/register" className="auth-tab">
              Inscription
            </Link>
          </div>

          <div className="auth-form-box">
            <h1>Bienvenue ! 👋</h1>
            <p className="subtitle auth-subtitle-center">
              Connectez-vous pour continuer sur QuizArena.
            </p>

            {error && (
              <div className="alert alert-error">
                <strong>Connexion impossible</strong>
                <div>{error}</div>
              </div>
            )}

            {slowNotice && (
              <div className="alert alert-info">
                ⏳ Le serveur démarre (cold start), merci de patienter quelques
                secondes...
              </div>
            )}

            <form onSubmit={handleSubmit} className="form">
              <label className="field">
                <span>✉️ Adresse email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@estin.dz"
                />
              </label>

              <label className="field">
                <span>🔒 Mot de passe</span>
                <div className="password-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Votre mot de passe"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Masquer" : "Afficher"}
                  </button>
                </div>
              </label>

              <label className="field">
                <span>
                  🔑 Code secret{" "}
                  <small className="muted-text">
                    (obligatoire Enseignant · optionnel Étudiant)
                  </small>
                </span>
                <input
                  type="text"
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value)}
                  placeholder="Laissez vide si vous êtes étudiant"
                />
              </label>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting}
              >
                {submitting ? "Connexion..." : "Se connecter →"}
              </button>
            </form>

            <p className="auth-footer">
              Pas encore de compte ? <Link to="/register">Créer un compte</Link>
            </p>

            <div className="demo-bar">
              <span className="muted-text">Aperçu rapide sans Backend :</span>
              <div className="demo-bar-buttons">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    enterDemoMode("TEACHER");
                    navigate("/teacher");
                  }}
                >
                  👨‍🏫 Espace Enseignant
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    enterDemoMode("STUDENT");
                    navigate("/student");
                  }}
                >
                  🎓 Espace Étudiant
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
