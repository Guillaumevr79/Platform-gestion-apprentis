import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import { getRoleHomePath } from "../routing/roleRouting.js";
import Illustration from "../../assets/illustration.svg";

const DEMO_ACCOUNTS = [
  { label: "Administrateur (valeurs .env)", email: "admin@example.com", password: "Admin2025sigl!" },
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
    <div className="login-shell">
      <section className="card login-card">
        <div className="split">
          <div className="form-col">
            <div className="logo">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="24" height="24" rx="6" fill="#4f46e5" />
                <path d="M7 12h10M7 8h10M7 16h6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div style={{ marginLeft: 12 }}>
                <strong>SIGL</strong>
                <div style={{ fontSize: 12, color: "#6b7280" }}>Plateforme apprentis</div>
              </div>
            </div>

            <h2 style={{ marginTop: 6 }}>Connexion</h2>
            <p className="lead">Identifiez-vous pour accéder à vos ressources personnalisées.</p>

            <form className="stack" onSubmit={handleSubmit}>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="prenom.nom@entreprise.com"
                  required
                />
              </label>
              <label>
                Mot de passe
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="********"
                  required
                />
              </label>

              {(localError || error) && <p className="error">{localError || error}</p>}

              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
                <button type="submit" disabled={disableSubmit}>
                  {loading ? "Connexion..." : "Se connecter"}
                </button>
                <Link to="/register" className="ghost" style={{ textDecoration: "none" }}>
                  Créer un compte
                </Link>
              </div>
            </form>

            <details>
              <summary>Comptes de démonstration</summary>
              <ul className="demo-list">
                {DEMO_ACCOUNTS.map((account) => (
                  <li key={account.email}>
                    <span>{account.label}</span>
                    <button type="button" onClick={() => quickFill(account)}>
                      Remplir
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          </div>

          <aside className="illus-col">
            <img src={Illustration} alt="Illustration" className="login-illustration" />
            <p style={{ marginTop: 12 }} className="lead">Accédez à votre tableau de bord, gérez vos rapports et planifiez vos soutenances.</p>
          </aside>
        </div>
      </section>
    </div>
  );
}
