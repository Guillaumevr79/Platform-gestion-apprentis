import { useMemo, useState } from "react";

import { useAuth } from "../../hooks/useAuth.js";
import CreateUserForm from "./CreateUserForm.jsx";
import UserList from "./UserList.jsx";
import AssignRelationForm from "./AssignRelationForm.jsx";
import TutorApprentis from "./TutorApprentis.jsx";
import Modal from "../ui/Modal.jsx";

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
  const [viewMode, setViewMode] = useState('users'); // 'users' | 'assign' | 'tutor'
  const [createModalOpen, setCreateModalOpen] = useState(false);

    return (
      <section className="role-card">
        <div className="card">
          <p className="chip">Rôle : {user.role}</p>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>{content.title}</h2>
          <p className="lead">{content.intro}</p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          <button className="ghost" onClick={() => setCreateModalOpen(true)} aria-label="Créer un utilisateur">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 5v14"></path>
              <path d="M5 12h14"></path>
            </svg>
            <span style={{ marginLeft: '0.5rem' }}>Créer user</span>
          </button>

          <button className="ghost" onClick={() => setViewMode('tutor')}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span style={{ marginLeft: '0.5rem' }}>Voir mes apprentis</span>
          </button>

          <button className="ghost" onClick={() => setViewMode('users')}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M3 7h18"></path>
              <path d="M3 12h18"></path>
              <path d="M3 17h18"></path>
            </svg>
            <span style={{ marginLeft: '0.5rem' }}>Tous les utilisateurs</span>
          </button>

          <button className="ghost" onClick={() => setViewMode('assign')}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <path d="M8 7h8"></path>
              <path d="M12 3v4"></path>
            </svg>
            <span style={{ marginLeft: '0.5rem' }}>Assigner responsable</span>
          </button>
        </div>
        <div style={{ marginTop: '1rem' }}>
          {viewMode === 'tutor' && (
            <div className="dashboard-grid">
              <div className="panel">
                <TutorApprentis />
              </div>
            </div>
          )}

          {viewMode === 'users' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                <button className="btn small" onClick={() => setCreateModalOpen(true)} aria-label="Ajouter utilisateur">+ Ajouter</button>
              </div>
              <div className="panel">
                <UserList version={usersVersion} onRefresh={() => setUsersVersion(Date.now())} />
              </div>
            </div>
          )}

          {viewMode === 'assign' && (
            <div className="panel">
              <h3>Assigner un responsable</h3>
              <AssignRelationForm version={usersVersion} />
            </div>
          )}

          <Modal open={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Créer un utilisateur">
            <CreateUserForm onUserCreated={() => { setUsersVersion(Date.now()); setCreateModalOpen(false); }} />
          </Modal>
        </div>
      </section>
    );
  }
  // For manager-like roles show their apprentis list
  if (["tuteur", "maitre_apprentissage", "rh"].includes(user.role)) {
    return (
      <section className="role-card">
        <div className="card">
          <p className="chip">Rôle : {user.role}</p>
          <h2>{content.title}</h2>
          <p className="lead">{content.intro}</p>
        </div>
        <div className="dashboard-grid">
          <div className="panel">
            <TutorApprentis />
          </div>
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
