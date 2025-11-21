import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { listUsers } from '../api/users.js';
import '../styles/coordinatrice-users.css';
import '../styles/coordinatrice-users.css';

export function CoordinatriceUsersPage() {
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
      setError("Impossible de charger les utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      'apprenti': 'Apprenti',
      'tuteur_pedagogique': 'Tuteur péda.',
      'maitre_apprentissage': "Maître d'app.",
      'rh': 'RH',
      'rh_entreprise': 'RH Entreprise',
      'coordinatrice': 'Coordinatrice'
    };
    return labels[role] || role;
  };

  const getRoleColor = (role) => {
    const colors = {
      'apprenti': '#3b82f6',
      'tuteur_pedagogique': '#8b5cf6',
      'maitre_apprentissage': '#ec4899',
      'rh': '#10b981',
      'rh_entreprise': '#10b981',
      'coordinatrice': '#f59e0b'
    };
    return colors[role] || '#6b7280';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Non défini';
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(dateString));
  };

  if (loading) {
    return (
      <div className="users-page-container">
        <div className="loading">Chargement des utilisateurs...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="users-page-container">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="users-page-container">
      <div className="users-header">
        <h2>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          Liste des utilisateurs
        </h2>
        <p className="users-count">{users.length} utilisateur{users.length > 1 ? 's' : ''}</p>
      </div>

      <div className="users-grid">
        {users.map(user => (
          <div key={user.id} className="user-card">
            <div className="user-avatar">
              {user.first_name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="user-info">
              <div className="user-name">
                {user.first_name} {user.last_name}
              </div>
              <div className="user-email">{user.email}</div>
              <div className="user-meta">
                <span 
                  className="user-role-badge" 
                  style={{ backgroundColor: getRoleColor(user.role) }}
                >
                  {getRoleLabel(user.role)}
                </span>
                <span className={`user-status ${user.is_active ? 'active' : 'inactive'}`}>
                  {user.is_active ? 'Actif' : 'Inactif'}
                </span>
              </div>
              <div className="user-date">
                Créé le {formatDate(user.created_at)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {users.length === 0 && (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          <p>Aucun utilisateur trouvé</p>
        </div>
      )}
    </div>
  );
}
