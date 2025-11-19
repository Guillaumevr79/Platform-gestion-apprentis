import { useEffect, useState } from "react";
import "./WelcomeModal.css";

export function WelcomeModal({ user, onClose }) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Afficher la modal après un court délai
    const showTimer = setTimeout(() => {
      setIsVisible(true);
    }, 300);

    // Fermer automatiquement après 4 secondes
    const autoCloseTimer = setTimeout(() => {
      handleClose();
    }, 4000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(autoCloseTimer);
    };
  }, []);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bonjour";
    if (hour < 18) return "Bon après-midi";
    return "Bonsoir";
  };

  const getRoleLabel = (role) => {
    const roles = {
      admin: "Administrateur",
      coordinatrice: "Coordinatrice",
      manager: "Manager",
      learner: "Apprenant"
    };
    return roles[role] || role;
  };

  if (!isVisible && !isExiting) return null;

  return (
    <div className={`welcome-overlay ${isExiting ? 'exiting' : ''}`} onClick={handleClose}>
      <div className={`welcome-modal ${isExiting ? 'exiting' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="welcome-icon">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </div>
        <h2 className="welcome-title">{getGreeting()}, {user.first_name} !</h2>
        <p className="welcome-subtitle">Bienvenue sur la plateforme SIGL</p>
        <div className="welcome-role">
          <span className="role-badge">{getRoleLabel(user.role)}</span>
        </div>
        <button className="welcome-close-btn" onClick={handleClose} aria-label="Fermer">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>
  );
}
