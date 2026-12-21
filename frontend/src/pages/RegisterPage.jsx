import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { BrandCapIcon } from "../components/Illustrations";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("student");
  const [secretCode, setSecretCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Le nom complet doit contenir au moins 2 caractères.");
      return;
    }
    if (
      role === "student" &&
      !email.trim().toLowerCase().endsWith("@estin.dz")
    ) {
      setError(
        "L'adresse email d'un étudiant doit être de la forme nom@estin.dz."
      );
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    if (role === "teacher" && !secretCode.trim()) {
      setError("Le code secret est obligatoire pour un compte Enseignant.");
      return;
    }

    setSubmitting(true);
    setSlowNotice(false);
    const timer = setTimeout(() => setSlowNotice(true), 3000);

    try {
      const user = await register({
        full_name: fullName.trim(),
        email,
        password,
        role,
        secret_code: secretCode.trim() || null,
      });
      navigate(
        user.role?.toLowerCase() === "teacher" ? "/teacher" : "/student"
      );
    } catch (err) {
      setError(err.message || "Erreur lors de l'inscription.");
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
            <h2 className="hero-title">Un compte, deux espaces. ✨</h2>
            <p className="hero-subtitle">
              Les enseignants créent et suivent leurs quiz. Les étudiants les
              passent et consultent leur classement.
            </p>
            <div className="hero-pills">
              <span className="hero-pill">🎯 Quiz sur mesure</span>
              <span className="hero-pill">📊 Correction auto</span>
              <span className="hero-pill">🏆 Podium & Badges</span>
            </div>
          </div>

          <div className="hero-footer">Projet GL · QuizArena</div>
        </aside>

        <main className="auth-main">
          <div className="auth-tabs">
            <Link to="/login" className="auth-tab">
              Connexion
            </Link>
            <Link to="/register" className="auth-tab active">
              Inscription
            </Link>
          </div>

          <div className="auth-form-box">
            <h1>Créer un compte 🚀</h1>
            <p className="subtitle auth-subtitle-center">
              Rejoignez QuizArena en quelques secondes.
            </p>

            {error && (
              <div className="alert alert-error">
                <strong>Inscription impossible</strong>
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
                <span>👤 Nom complet</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Prénom Nom"
                />
              </label>

              <label className="field">
                <span>
                  ✉️ Adresse email{" "}
                  {role === "student" && (
                    <small className="muted-text">(@estin.dz requis)</small>
                  )}
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    role === "student"
                      ? "nom@estin.dz"
                      : "prenom.nom@universite.dz"
                  }
                />
              </label>

              <div className="two-cols">
                <label className="field">
                  <span>🔒 Mot de passe</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6 car. min."
                  />
                </label>

                <label className="field">
                  <span>🔒 Confirmation</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirmer"
                  />
                </label>
              </div>

              <div className="field">
                <span>Je suis</span>
                <div className="role-grid">
                  <label
                    className={`role-card ${role === "student" ? "selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="student"
                      checked={role === "student"}
                      onChange={() => setRole("student")}
                    />
                    <span className="role-radio" />
                    <div>
                      <strong>🎓 Étudiant</strong>
                      <p>Passer des quiz et voir mon classement</p>
                    </div>
                  </label>

                  <label
                    className={`role-card ${role === "teacher" ? "selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="teacher"
                      checked={role === "teacher"}
                      onChange={() => setRole("teacher")}
                    />
                    <span className="role-radio" />
                    <div>
                      <strong>👨‍🏫 Enseignant</strong>
                      <p>Créer des quiz et suivre les résultats</p>
                    </div>
                  </label>
                </div>
              </div>

              <label className="field">
                <span>
                  🔑 Code secret{" "}
                  <small className="muted-text">
                    {role === "teacher"
                      ? "(obligatoire pour Enseignant)"
                      : "(optionnel pour Étudiant)"}
                  </small>
                </span>
                <input
                  type="text"
                  required={role === "teacher"}
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value)}
                  placeholder={
                    role === "teacher"
                      ? "Entrez le code secret enseignant"
                      : "Laissez vide si vous êtes étudiant"
                  }
                />
              </label>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting}
              >
                {submitting ? "Création du compte..." : "Créer un compte →"}
              </button>
            </form>

            <p className="auth-footer">
              Déjà inscrit ? <Link to="/login">Se connecter</Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
