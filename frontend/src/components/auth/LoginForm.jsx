import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import { getRoleHomePath } from "../routing/roleRouting.js";
import loginImage from "../../assets/login.png";
import "./LoginForm.css";

const DEMO_ACCOUNTS = [
  // Utilise les mêmes identifiants que le .env backend pour éviter les erreurs de connexion
  { label: "Administrateur (valeurs .env)", email: "admin@example.com", password: "Admin2025sig1!" },
];

export function LoginForm() {
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [localError, setLocalError] = useState(null);

  const disableSubmit = useMemo(() => loading || !form.email || !form.password, [loading, form]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError(null);
    try {
      const authenticatedUser = await login(form.email, form.password);
      const destination = getRoleHomePath(authenticatedUser?.role);
      navigate(destination, { replace: true });
    } catch (err) {
      setLocalError(err.message);
    }
  };

  const quickFill = (account) => {
    setForm({ email: account.email, password: account.password });
  };

  return (
    <div className="modern-login-container">
      <div className="modern-login-card">
        <div className="login-left">
          <div className="login-header">
            <div className="logo-badge">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="24" height="24" rx="6" fill="url(#logoGradient)" />
                <path d="M7 12h10M7 8h10M7 16h6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <defs>
                  <linearGradient id="logoGradient" x1="0" y1="0" x2="24" y2="24">
                    <stop offset="0%" stopColor="#667eea" />
                    <stop offset="100%" stopColor="#764ba2" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <h1>Bienvenue</h1>
            <p className="subtitle">Connectez-vous à votre espace SIGL</p>
          </div>

          <form className="modern-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Adresse email</label>
              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="prenom.nom@entreprise.com"
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Mot de passe</label>
              <input
                id="password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Entrez votre mot de passe"
                required
                autoComplete="current-password"
              />
            </div>

            {(localError || error) && <div className="error-message">{localError || error}</div>}

            <button type="submit" disabled={disableSubmit} className="submit-button">
              {loading ? "Connexion en cours..." : "Se connecter"}
            </button>

            <Link to="/forgot-password" className="forgot-link">
              Mot de passe oublié ?
            </Link>
          </form>

          <details className="demo-details">
            <summary>Comptes de démonstration</summary>
            <ul className="demo-list">
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.email}>
                  <span>{account.label}</span>
                  <button type="button" onClick={() => quickFill(account)} className="quick-fill-btn">
                    Remplir
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </div>

        <div className="login-right">
          <div className="image-container">
            <img src={loginImage} alt="SIGL Platform" className="login-image" />
            <div className="image-overlay">
              <h3>Plateforme de gestion des apprentis</h3>
              <p>Suivez votre parcours de formation, déposez vos rapports et préparez vos soutenances en toute simplicité.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
