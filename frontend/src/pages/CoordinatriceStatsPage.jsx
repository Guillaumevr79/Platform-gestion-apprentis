import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { listUsers } from '../api/users.js';
import '../styles/coordinatrice-stats.css';

export function CoordinatriceStatsPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (token) {
      loadUsers();
    }
  }, [token]);

  const loadUsers = async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      setError(null);
      const data = await listUsers(token, { skip: 0, limit: 100 });
      setUsers(data);
    } catch (err) {
      console.error("Erreur lors du chargement des utilisateurs:", err);
      setError("Impossible de charger les statistiques");
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    totalUsers: users.length,
    apprentis: users.filter(u => u.role === 'apprenti').length,
    tuteurs: users.filter(u => u.role === 'tuteur_pedagogique').length,
    maitres: users.filter(u => u.role === 'maitre_apprentissage').length,
    rh: users.filter(u => u.role === 'rh' || u.role === 'rh_entreprise').length,
    activeUsers: users.filter(u => u.is_active).length,
  };

  const getRoleColor = (role) => {
    const colors = {
      'total': '#667eea',
      'apprentis': '#3b82f6',
      'tuteurs': '#8b5cf6',
      'maitres': '#ec4899',
      'rh': '#10b981'
    };
    return colors[role] || '#6b7280';
  };

  if (loading) {
    return (
      <div className="stats-page-container">
        <div className="loading">Chargement des statistiques...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="stats-page-container">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="stats-page-container">
      <div className="stats-header">
        <h2>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          Statistiques de la plateforme
        </h2>
      </div>

      <div className="stats-grid-large">
        {/* Total utilisateurs */}
        <div className="stat-card-large primary">
          <div className="stat-icon" style={{ backgroundColor: getRoleColor('total') }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-label">Utilisateurs totaux</div>
            <div className="stat-detail">{stats.activeUsers} actifs</div>
          </div>
        </div>

        {/* Apprentis */}
        <div className="stat-card-large">
          <div className="stat-icon" style={{ backgroundColor: getRoleColor('apprentis') }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.apprentis}</div>
            <div className="stat-label">Apprentis</div>
            <div className="stat-detail">{Math.round((stats.apprentis / stats.totalUsers) * 100) || 0}% du total</div>
          </div>
        </div>

        {/* Tuteurs */}
        <div className="stat-card-large">
          <div className="stat-icon" style={{ backgroundColor: getRoleColor('tuteurs') }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
              <path d="M6 12v5c3 3 9 3 12 0v-5"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.tuteurs}</div>
            <div className="stat-label">Tuteurs pédagogiques</div>
            <div className="stat-detail">{Math.round((stats.tuteurs / stats.totalUsers) * 100) || 0}% du total</div>
          </div>
        </div>

        {/* Maîtres */}
        <div className="stat-card-large">
          <div className="stat-icon" style={{ backgroundColor: getRoleColor('maitres') }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.maitres}</div>
            <div className="stat-label">Maîtres d'apprentissage</div>
            <div className="stat-detail">{Math.round((stats.maitres / stats.totalUsers) * 100) || 0}% du total</div>
          </div>
        </div>

        {/* RH */}
        <div className="stat-card-large">
          <div className="stat-icon" style={{ backgroundColor: getRoleColor('rh') }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <polyline points="17 11 19 13 23 9"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.rh}</div>
            <div className="stat-label">Ressources Humaines</div>
            <div className="stat-detail">{Math.round((stats.rh / stats.totalUsers) * 100) || 0}% du total</div>
          </div>
        </div>
      </div>

      {/* Graphique de répartition */}
      <div className="chart-section">
        <h3>Répartition par rôle</h3>
        <div className="chart-bars">
          <div className="chart-bar">
            <div className="bar-label">Apprentis</div>
            <div className="bar-container">
              <div 
                className="bar-fill" 
                style={{ 
                  width: `${(stats.apprentis / stats.totalUsers) * 100}%`,
                  backgroundColor: getRoleColor('apprentis')
                }}
              ></div>
            </div>
            <div className="bar-value">{stats.apprentis}</div>
          </div>

          <div className="chart-bar">
            <div className="bar-label">Tuteurs péda.</div>
            <div className="bar-container">
              <div 
                className="bar-fill" 
                style={{ 
                  width: `${(stats.tuteurs / stats.totalUsers) * 100}%`,
                  backgroundColor: getRoleColor('tuteurs')
                }}
              ></div>
            </div>
            <div className="bar-value">{stats.tuteurs}</div>
          </div>

          <div className="chart-bar">
            <div className="bar-label">Maîtres d'app.</div>
            <div className="bar-container">
              <div 
                className="bar-fill" 
                style={{ 
                  width: `${(stats.maitres / stats.totalUsers) * 100}%`,
                  backgroundColor: getRoleColor('maitres')
                }}
              ></div>
            </div>
            <div className="bar-value">{stats.maitres}</div>
          </div>

          <div className="chart-bar">
            <div className="bar-label">RH</div>
            <div className="bar-container">
              <div 
                className="bar-fill" 
                style={{ 
                  width: `${(stats.rh / stats.totalUsers) * 100}%`,
                  backgroundColor: getRoleColor('rh')
                }}
              ></div>
            </div>
            <div className="bar-value">{stats.rh}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
