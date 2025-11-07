import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import { getRoleHomePath } from "../routing/roleRouting.js";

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
    <section className="card">
      <h2>Connexion</h2>
      <p>Identifiez-vous pour accéder à vos ressources personnalisées.</p>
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
        <button type="submit" disabled={disableSubmit}>
          {loading ? "Connexion..." : "Se connecter"}
        </button>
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
    </section>
  );
}
