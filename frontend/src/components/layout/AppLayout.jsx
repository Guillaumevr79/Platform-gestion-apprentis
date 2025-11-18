import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// notifyUnauthorized not used here (removed simulate-expiration helper)
import { useAuth } from "../../hooks/useAuth.js";

export function AppLayout({ children }) {
  const { user, logout, autoLogoutMessage, clearAutoLogoutMessage } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState(null);

  // If the user's account has a temporary password, force redirect to change-password
  // This covers both first login and the case where admin created a user with a temp password
  useEffect(() => {
    if (user && user.is_temp_password) {
      navigate("/change-password", { replace: true });
    }
  }, [user, navigate]);

  // Close popover on route change
  useEffect(() => {
    return () => setPopoverOpen(false);
  }, [navigate]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
      setPopoverOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // simulate expiration removed — keep codebase clean; use backend/sessionManager tooling when needed

  const handleCopyEmail = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(user.email);
      setCopyStatus(t('copied'));
      setTimeout(() => setCopyStatus(null), 1500);
    } catch (err) {
      setCopyStatus(t('copy_error'));
      setTimeout(() => setCopyStatus(null), 1500);
    }
  };

  const isDev = import.meta.env?.DEV;

  // Minimal i18n support (extendable)
  const locale = navigator.language && navigator.language.startsWith('en') ? 'en' : 'fr';
  const t = (key) => {
    const dict = {
      fr: {
        status: 'Statut',
        first_name: 'Prénom',
        last_name: 'Nom',
        email: 'Email',
        copy_email: "Copier l'email",
        copied: 'Copié',
        copy_error: 'Erreur',
        logout: 'Déconnexion',
      },
      en: {
        status: 'Status',
        first_name: 'First name',
        last_name: 'Last name',
        email: 'Email',
        copy_email: 'Copy email',
        copied: 'Copied',
        copy_error: 'Error',
        logout: 'Logout',
      },
    };
    return dict[locale][key] || key;
  };

  // Format last login if present
  const formattedLastLogin = user && user.last_login ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(user.last_login)) : '—';

  return (
    <div className="app-shell">
      {autoLogoutMessage ? (
        <div className="toast" role="status">
          <span>{autoLogoutMessage}</span>
          <button type="button" onClick={clearAutoLogoutMessage}>
            Compris
          </button>
        </div>
      ) : null}
      <header className="app-header">
        <div>
          <p className="eyebrow">Plateforme SIGL</p>
          <h1>Accès aux ressources</h1>
          <p>Authentification centralisée et visibilité par rôle.</p>
        </div>
        {user ? (
          <div className="user-actions">
            <div className={`user-summary ${popoverOpen ? 'open' : ''}`} title="Infos utilisateur" onClick={() => setPopoverOpen((s) => !s)}>
              <button className="icon-btn user-icon" type="button" aria-label="Informations utilisateur">
                {/* user svg */}
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </button>
              <div className="user-email">{user.first_name + " " + user.last_name}</div>
              {/* Floating popover moved inside user-summary so it only opens when hovering or toggled */}
              <div className="user-popover" role="dialog" aria-label="Informations utilisateur" aria-hidden={!popoverOpen}>
                <div className="user-popover-row">
                  <div className="popover-label">Statut</div>
                  <div className="popover-value">
                    <span className={`status-pill ${user.is_active ? 'active' : 'inactive'}`}>
                      {user.is_active ? (locale === 'en' ? 'Active' : 'Actif') : (locale === 'en' ? 'Inactive' : 'Inactif')}
                    </span>
                    <span className="status-date">{formattedLastLogin !== '—' ? `${formattedLastLogin}` : ''}</span>
                  </div>
                </div>
                <div className="user-popover-row">
                  <div className="popover-label">Prénom</div>
                  <div className="popover-value">{user.first_name || '—'}</div>
                </div>
                <div className="user-popover-row">
                  <div className="popover-label">Nom</div>
                  <div className="popover-value">{user.last_name || '—'}</div>
                </div>
                <div className="user-popover-row">
                  <div className="popover-label">Email</div>
                  <div className="popover-value" title={user.email} style={{ wordBreak: 'normal' }}>{user.email}</div>
                </div>
                <div className="user-popover-actions">
                  <button type="button" className="popover-copy-btn icon" onClick={handleCopyEmail} aria-label={t('copy_email')}>
                    {/* copy svg */}
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  </button>
                  <button type="button" className="popover-logout-btn" onClick={(ev) => { ev.stopPropagation(); handleLogout(); }} aria-label={t('logout')}>
                    {/* logout svg icon (keeps accessible label) */}
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                      <polyline points="16 17 21 12 16 7"></polyline>
                      <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                  </button>
                </div>
                {copyStatus ? <div className="copy-toast">{copyStatus === 'Copié' || copyStatus === 'Copied' ? t('copied') : t('copy_error')}</div> : null}
              </div>
            </div>
            {/* logout moved into popover actions; no dev-only simulate button */}
          </div>
        ) : null}
      </header>
      <main>{children}</main>
    </div>
  );
}
