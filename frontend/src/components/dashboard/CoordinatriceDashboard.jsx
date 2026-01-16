import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { listUsers } from '../../api/users';
import { 
  UserIcon, UsersIcon, AcademicCapIcon, UserGroupIcon, 
  TargetIcon, UnlinkIcon, ClipboardListIcon, LoadingIcon, CalendarIcon
} from '../icons/Icons';
import '../../styles/coordinatrice-dashboard.css';

export function CoordinatriceDashboard({ onNavigate }) {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (token) {
      loadUsers();
    }
  }, [token]);

  const loadUsers = async () => {
    if (!token) return; // Ne pas charger si pas de token
    
    try {
      setLoading(true);
      setError(null);
      const data = await listUsers(token, { skip: 0, limit: 100 }); // Charger les utilisateurs (limite serveur: 100)
      setUsers(data);
    } catch (err) {
      console.error("Erreur lors du chargement des utilisateurs:", err);
      setError("Impossible de charger les statistiques");
    } finally {
      setLoading(false);
    }
  };  // Statistiques
  const stats = {
    totalUsers: users.length,
    apprentis: users.filter(u => u.role === 'apprenti').length,
    tuteurs: users.filter(u => u.role === 'tuteur_pedagogique').length,
    maitres: users.filter(u => u.role === 'maitre_apprentissage').length,
    rh: users.filter(u => u.role === 'rh' || u.role === 'rh_entreprise').length,
    activeUsers: users.filter(u => u.is_active).length,
  };

  const quickActions = [
    {
      id: 'create-user',
      title: 'Créer un utilisateur',
      description: 'Ajouter un nouvel utilisateur au système',
      icon: UserIcon,
      color: '#3b82f6',
      action: () => onNavigate('users', true) // users mode + open modal
    },
    {
      id: 'assign',
      title: 'Assigner responsables',
      description: 'Lier apprentis et responsables via drag & drop',
      icon: TargetIcon,
      color: '#8b5cf6',
      action: () => onNavigate('assign')
    },
    {
      id: 'unassign',
      title: 'Désassigner',
      description: 'Retirer des relations existantes',
      icon: UnlinkIcon,
      color: '#f59e0b',
      action: () => onNavigate('unassign')
    },
    {
      id: 'templates',
      title: 'Gérer les grilles',
      description: 'Modèles de compétences',
      icon: ClipboardListIcon,
      color: '#10b981',
      action: () => onNavigate('templates')
    }
  ];

  if (loading) {
    return (
      <div className="loading-container">
        <LoadingIcon className="icon icon-loading" /> 
        <span>Chargement du tableau de bord...</span>
      </div>
    );
  }

  return (
    <div className="coordinatrice-dashboard">
      {error && <div className="alert alert-error">{error}</div>}

      {/* Welcome Section */}
      <div className="welcome-section">
        <div className="welcome-content">
          <h1>Bienvenue, {user?.first_name}!</h1>
          <p>Gérez les utilisateurs et les relations apprentis-responsables</p>
        </div>
        <div className="welcome-meta">
          <span className="meta-item">
            <CalendarIcon /> 
            {new Date().toLocaleDateString('fr-FR', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-header">
            <div className="stat-icon" style={{ background: '#3b82f6' }}>
              <UsersIcon />
            </div>
            <span className="stat-label">Total utilisateurs</span>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-details">{stats.activeUsers} actifs</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon" style={{ background: '#f59e0b' }}>
              <AcademicCapIcon />
            </div>
            <span className="stat-label">Apprentis</span>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.apprentis}</div>
            <div className="stat-details">Étudiants en formation</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon" style={{ background: '#8b5cf6' }}>
              <UserGroupIcon />
            </div>
            <span className="stat-label">Tuteurs</span>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.tuteurs}</div>
            <div className="stat-details">Tuteurs pédagogiques</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon" style={{ background: '#14b8a6' }}>
              <UserGroupIcon />
            </div>
            <span className="stat-label">Maîtres d'apprentissage</span>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.maitres}</div>
            <div className="stat-details">Responsables en entreprise</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon" style={{ background: '#10b981' }}>
              <UserIcon />
            </div>
            <span className="stat-label">RH</span>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.rh}</div>
            <div className="stat-details">Ressources humaines</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions-section">
        <h2>Actions rapides</h2>
        <div className="quick-actions-grid">
          {quickActions.map(action => (
            <div 
              key={action.id} 
              className="action-card"
              onClick={action.action}
            >
              <div className="action-icon" style={{ background: action.color }}>
                <action.icon />
              </div>
              <div className="action-content">
                <h3>{action.title}</h3>
                <p>{action.description}</p>
              </div>
              <div className="action-arrow">→</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Users Section */}
      <div className="recent-section">
        <div className="section-header">
          <h2>Derniers utilisateurs créés</h2>
          <button 
            className="view-all-btn"
            onClick={() => onNavigate('users')}
          >
            Voir tous →
          </button>
        </div>
        <div className="users-list">
          {users.slice(-5).reverse().map(u => (
            <div key={u.id} className="user-item">
              <div className="user-avatar" style={{ background: getRoleColor(u.role) }}>
                {(u.first_name?.[0] || u.email[0]).toUpperCase()}
              </div>
              <div className="user-info">
                <div className="user-name">{u.first_name} {u.last_name}</div>
                <div className="user-email">{u.email}</div>
              </div>
              <div className="user-role-badge" style={{ background: getRoleColor(u.role) }}>
                {getRoleLabel(u.role)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Helper functions
function getRoleColor(role) {
  const colors = {
    'apprenti': '#f59e0b',
    'tuteur_pedagogique': '#3b82f6',
    'maitre_apprentissage': '#8b5cf6',
    'rh': '#10b981',
    'rh_entreprise': '#14b8a6',
    'coordinatrice': '#ef4444'
  };
  return colors[role] || '#6b7280';
}

function getRoleLabel(role) {
  const labels = {
    'apprenti': 'Apprenti',
    'tuteur_pedagogique': 'Tuteur péd.',
    'maitre_apprentissage': 'Maître app.',
    'rh': 'RH',
    'rh_entreprise': 'RH Ent.',
    'coordinatrice': 'Coordinatrice'
  };
  return labels[role] || role;
}
