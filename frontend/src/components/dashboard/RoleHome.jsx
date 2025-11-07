import { useMemo } from "react";

import { useAuth } from "../../hooks/useAuth.js";

const ROLE_CONTENT = {
  admin: {
    title: "Espace administrateur",
    intro: "Pilotez la plateforme SIGL et ajustez les accès en toute confiance.",
    highlights: [
      "Vision consolidée des indicateurs clés",
      "Supervision des comptes et des rôles",
      "Suivi temps réel des demandes critiques",
    ],
  },
  manager: {
    title: "Espace manager",
    intro: "Accompagnez vos équipes et priorisez leurs besoins de ressources.",
    highlights: [
      "Vue synthétique des allocations",
      "Workflow de validation simplifié",
      "Alertes sur les blocages projets",
    ],
  },
  learner: {
    title: "Espace apprenant",
    intro: "Retrouvez vos ressources et parcours personnalisés.",
    highlights: [
      "Catalogue mis à jour en continu",
      "Suivi de progression pédagogique",
      "Accès rapide aux supports essentiels",
    ],
  },
};

export function RoleHome() {
  const { user } = useAuth();
  const content = useMemo(() => ROLE_CONTENT[user?.role] ?? ROLE_CONTENT.learner, [user?.role]);

  if (!user) return null;

  return (
    <section className="card role-card">
      <p className="chip">Rôle : {user.role}</p>
      <h2>{content.title}</h2>
      <p className="lead">{content.intro}</p>
      <ul className="highlights">
        {content.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
