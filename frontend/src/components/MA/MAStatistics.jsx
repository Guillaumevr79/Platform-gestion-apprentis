import './MAStatistics.css';

/**
 * Composant de statistiques pour le dashboard MA
 * Affiche des métriques clés sur les apprentis
 */
const MAStatistics = ({ apprentis, selectedApprenti }) => {
  const totalApprentis = apprentis.length;
  
  // Calcul des statistiques
  const stats = {
    total: totalApprentis,
    active: apprentis.filter(a => a.is_active).length,
    inactive: apprentis.filter(a => !a.is_active).length,
  };

  return (
    <div className="ma-statistics">
      <div className="stat-card">
        <div className="stat-icon apprentis">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
        </div>
        <div className="stat-content">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Apprentis assignés</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon active">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 6v6l4 2"></path>
          </svg>
        </div>
        <div className="stat-content">
          <div className="stat-value">{stats.active}</div>
          <div className="stat-label">Actifs</div>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-icon inactive">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="16"></line>
            <line x1="8" y1="12" x2="16" y2="12"></line>
          </svg>
        </div>
        <div className="stat-content">
          <div className="stat-value">{stats.inactive}</div>
          <div className="stat-label">Inactifs</div>
        </div>
      </div>

      {selectedApprenti && (
        <div className="stat-card selected">
          <div className="stat-icon selected">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-value">{selectedApprenti.first_name}</div>
            <div className="stat-label">Sélectionné</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MAStatistics;
