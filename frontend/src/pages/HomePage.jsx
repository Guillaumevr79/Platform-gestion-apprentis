import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";

import { useAuth } from "../hooks/useAuth.js";
import { getRoleHomePath } from "../components/routing/roleRouting.js";

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const target = getRoleHomePath(user.role);
    navigate(target, { replace: true });
  }, [user, navigate]);

  return (
    <section className="card" style={{ maxWidth: 980, margin: "2rem auto" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: "1.5rem", alignItems: "center" }}>
        <div>
          <p className="eyebrow">SIGL — Sprint 1</p>
          <h2 style={{ marginTop: 6, marginBottom: 8 }}>Plateforme de gestion des apprentis ingénieurs</h2>
          <p className="lead">Inscrivez-vous, tenez votre journal de formation, déposez vos rapports et préparez vos soutenances. Accès et vues personnalisées selon votre rôle.</p>

          <ul className="highlights" style={{ marginTop: 18 }}>
            <li>Connexion sécurisée (JWT)</li>
            <li>Gestion des ressources et documents</li>
            <li>Tableau de bord par rôle (admin / manager / apprenti)</li>
          </ul>

          <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
            <Link to="/login" className="ghost" style={{ textDecoration: "none" }}>
              Se connecter
            </Link>
            <a className="ghost" href="#" onClick={(e) => e.preventDefault()}>
              Découvrir
            </a>
          </div>
        </div>

        <div>
          <div className="card role-card">
            <h3 style={{ marginTop: 0 }}>Accès rapide</h3>
            <p style={{ marginBottom: 8 }}>Pages par rôle — tableau de bord et ressources.</p>
            <ul className="resource-list">
              <li>
                <strong>Apprenti</strong>
                <div className="chip">Journal & Dépôts</div>
              </li>
              <li>
                <strong>Maître</strong>
                <div className="chip">Suivi & Entretiens</div>
              </li>
              <li>
                <strong>Admin</strong>
                <div className="chip">Gestion utilisateurs</div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
