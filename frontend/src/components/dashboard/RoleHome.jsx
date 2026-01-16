import { useMemo, useState } from "react";

import { useAuth } from "../../hooks/useAuth.js";
import CreateUserForm from "./CreateUserForm.jsx";
import UserList from "./UserList.jsx";
import DragDropAssignRelation from "./DragDropAssignRelation.jsx";
import UnassignRelations from "./UnassignRelations.jsx";
import TutorApprentis from "./TutorApprentis.jsx";
import Modal from "../ui/Modal.jsx";
import { TemplateManager, DepositZoneManager } from "../Coordinatrice";
import { CoordinatriceDashboard } from "./CoordinatriceDashboard.jsx";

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

export function RoleHome({ initialView = 'dashboard' }) {
  const { user } = useAuth();
  const content = useMemo(() => ROLE_CONTENT[user?.role] ?? ROLE_CONTENT.learner, [user?.role]);

  if (!user) return null;

  // Special dashboard for coordinatrice: show creation form + user list
  const [usersVersion, setUsersVersion] = useState(Date.now());
  const [viewMode, setViewMode] = useState(initialView); // 'dashboard' | 'users' | 'assign' | 'unassign' | 'tutor' | 'templates'
  const [createModalOpen, setCreateModalOpen] = useState(false);

  if (user.role === "coordinatrice") {
    
    const handleNavigate = (mode, openModal = false) => {
      setViewMode(mode);
      if (openModal) {
        setCreateModalOpen(true);
      }
    };

    return (
      <section className="role-card">
        {/* Dashboard View (default) */}
        {viewMode === 'dashboard' && (
          <CoordinatriceDashboard onNavigate={handleNavigate} />
        )}
        
        {/* Other Views */}
        {viewMode !== 'dashboard' && (
          <>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
              <button className="ghost" onClick={() => setCreateModalOpen(true)} aria-label="Créer un utilisateur">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14"></path>
                  <path d="M5 12h14"></path>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Créer user</span>
              </button>

              <button className="ghost" onClick={() => setViewMode('tutor')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Voir mes apprentis</span>
              </button>

              <button className="ghost" onClick={() => setViewMode('users')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 7h18"></path>
                  <path d="M3 12h18"></path>
                  <path d="M3 17h18"></path>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Tous les utilisateurs</span>
              </button>

              <button className="ghost" onClick={() => setViewMode('assign')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <path d="M8 7h8"></path>
                  <path d="M12 3v4"></path>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Assigner responsables</span>
              </button>

              <button className="ghost" onClick={() => setViewMode('unassign')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="8.5" cy="7" r="4"></circle>
                  <line x1="18" y1="8" x2="23" y2="13"></line>
                  <line x1="23" y1="8" x2="18" y2="13"></line>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Désassigner</span>
              </button>

              <button className="ghost" onClick={() => setViewMode('templates')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Gérer compétences</span>
              </button>

              <button className="ghost" onClick={() => setViewMode('deposit-zones')}>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 7h18"></path>
                  <path d="M3 12h18"></path>
                  <path d="M3 17h18"></path>
                </svg>
                <span style={{ marginLeft: '0.5rem' }}>Zones de dépôt</span>
              </button>
            </div>
            
            <div style={{ marginTop: '1rem', width: '100%' }}>
              {viewMode === 'tutor' && (
                <div style={{ width: '100%' }}>
                  <TutorApprentis />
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
                  <DragDropAssignRelation version={usersVersion} />
                </div>
              )}

              {viewMode === 'unassign' && (
                <div className="panel">
                  <UnassignRelations version={usersVersion} />
                </div>
              )}

              {viewMode === 'templates' && (
                <TemplateManager />
              )}

              {viewMode === 'deposit-zones' && (
                <div className="panel">
                  <DepositZoneManager />
                </div>
              )}
            </div>
          </>
        )}

        <Modal open={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Créer un utilisateur">
          <CreateUserForm onUserCreated={() => { setUsersVersion(Date.now()); setCreateModalOpen(false); }} />
        </Modal>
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
