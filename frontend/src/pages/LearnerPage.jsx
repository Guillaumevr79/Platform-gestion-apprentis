import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getApprentiResponsables } from "../api/relations.js";
import "../styles/apprenti-home.css";

const fallbackMentor = { full_name: "Non assigné", email: "—", phone: "" };

export function LearnerPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [responsables, setResponsables] = useState([]);

  useEffect(() => {
    if (user?.id && token) {
      getApprentiResponsables(token, user.id)
        .then((data) => setResponsables(data || []))
        .catch((err) => console.warn("Could not load responsables:", err));
    }
  }, [user?.id, token]);

  const tuteur = useMemo(() => {
    const tuteurResp = responsables.find(r => 
      r.user?.role?.toLowerCase() === 'tuteur_pedagogique'
    );
    if (!tuteurResp) return fallbackMentor;
    const u = tuteurResp.user;
    return {
      full_name: u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim(),
      email: u.email,
      phone: u.phone
    };
  }, [responsables]);

  const maitre = useMemo(() => {
    const maitreResp = responsables.find(r => 
      r.user?.role?.toLowerCase() === 'maitre_apprentissage'
    );
    if (!maitreResp) return fallbackMentor;
    const u = maitreResp.user;
    return {
      full_name: u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim(),
      email: u.email,
      phone: u.phone
    };
  }, [responsables]);

  const quickActions = [
    {
      title: "Voir mes journaux",
      desc: "Consulte, ajoute et suis tes journaux de formation.",
      cta: "Aller aux journaux",
      onClick: () => navigate("/learner/journals"),
      tone: "indigo",
    },
    {
      title: "Programmer un entretien",
      desc: "Planifie un échange avec ton tuteur ou ton maître d’apprentissage.",
      cta: "Planifier",
      onClick: () => navigate("/learner/entretiens"),
      tone: "sky",
    },
    {
      title: "Mon profil",
      desc: "Met à jour tes informations, CV et documents.",
      cta: "Accéder au profil",
      onClick: () => navigate("/profile"),
      tone: "slate",
    },
  ];

  const tiles = [
    { label: "Rôle", value: "Apprenant" },
    { label: "Email", value: user?.email || "Non renseigné" },
    { label: "Dernière connexion", value: user?.last_login ? new Date(user.last_login).toLocaleString('fr-FR') : "—" },
  ];

  return (
    <div className="apprenti-home">
      <section className="hero-card">
        <div>
          <p className="kicker">Bienvenue</p>
          <h1>{user?.full_name || user?.first_name || user?.email}</h1>
          <p className="hero-desc">
            Un espace pour suivre ta formation, tes journaux et rester en lien avec tes encadrants.
          </p>
          <div className="hero-tiles">
            {tiles.map((t) => (
              <div className="tile" key={t.label}>
                <span>{t.label}</span>
                <strong>{t.value}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="hero-cta">
          <button className="btn primary" onClick={() => navigate("/profile")}>
            Accéder au profil
          </button>
          <button className="btn ghost" onClick={() => navigate("/learner/journals")}>
            Ouvrir mes journaux
          </button>
        </div>
      </section>

      <section className="mentors">
        <div className="mentors-header">
          <div>
            <p className="kicker">Équipe encadrante</p>
            <h2>Vos contacts privilégiés</h2>
          </div>
        </div>
        <div className="mentor-grid">
          <div className="mentor-card">
            <div className="tag indigo">Tuteur pédagogique</div>
            <h3>{tuteur.full_name || "Non assigné"}</h3>
            <p className="muted">{tuteur.email || "Email non renseigné"}</p>
            <p className="muted">{tuteur.phone || ""}</p>
          </div>
          <div className="mentor-card">
            <div className="tag navy-soft">Maître d’apprentissage</div>
            <h3>{maitre.full_name || "Non assigné"}</h3>
            <p className="muted">{maitre.email || "Email non renseigné"}</p>
            <p className="muted">{maitre.phone || ""}</p>
          </div>
        </div>
      </section>

      <section className="quick-actions">
        <h2>Actions rapides</h2>
        <div className="action-grid">
          {quickActions.map((action) => (
            <div className={`action-card ${action.tone}`} key={action.title}>
              <h3>{action.title}</h3>
              <p>{action.desc}</p>
              <button className="btn ghost" onClick={action.onClick}>
                {action.cta}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
