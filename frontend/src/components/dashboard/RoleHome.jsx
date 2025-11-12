import { useMemo, useState } from "react";

import { useAuth } from "../../hooks/useAuth.js";
import CreateUserForm from "./CreateUserForm.jsx";
import UserList from "./UserList.jsx";
import AssignRelationForm from "./AssignRelationForm.jsx";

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
  coordinatrice: {
    title: "Espace coordinatrice",
    intro: "Gérez les comptes utilisateurs et assignez des responsables aux apprentis.",
    highlights: [
      "Créer des comptes utilisateur",
      "Assigner tuteurs/maîtres/RH aux apprentis",
      "Superviser l'accès et les rôles",
    ],
  },
};

export function RoleHome() {
  const { user } = useAuth();
  const content = useMemo(() => ROLE_CONTENT[user?.role] ?? ROLE_CONTENT.learner, [user?.role]);

  if (!user) return null;

  // Special dashboard for coordinatrice: show creation form + user list
  const [usersVersion, setUsersVersion] = useState(Date.now());

  if (user.role === "coordinatrice") {
    return (
      <section className="role-card">
        <div className="card">
          <p className="chip">Rôle : {user.role}</p>
          <h2>{content.title}</h2>
          <p className="lead">{content.intro}</p>
        </div>
        <div className="dashboard-grid">
          <div className="panel">
            <h3>Créer un utilisateur</h3>
            <CreateUserForm onUserCreated={() => setUsersVersion(Date.now())} />
          </div>
          <div className="panel">
            <h3>Assigner un responsable</h3>
            <AssignRelationForm version={usersVersion} />
          </div>
        </div>
        <div className="panel" style={{ marginTop: '1.5rem' }}>
          <h3>Liste des utilisateurs</h3>
          <UserList version={usersVersion} onRefresh={() => setUsersVersion(Date.now())} />
        </div>
      </section>
    );
  }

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
