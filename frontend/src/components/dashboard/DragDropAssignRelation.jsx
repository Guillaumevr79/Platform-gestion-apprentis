import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { listUsers } from "../../api/users";
import { createRelation } from "../../api/relations";
import { 
  TargetIcon, 
  UsersIcon, 
  AcademicCapIcon, 
  UserGroupIcon,
  CheckCircleIcon,
  ExclamationCircleIcon
} from "../icons/Icons";
import "./DragDropAssign.css";

export default function DragDropAssignRelation({ version }) {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  
  // Paniers
  const [selectedApprentis, setSelectedApprentis] = useState([]);
  const [selectedResponsables, setSelectedResponsables] = useState([]);
  
  // Drag state
  const [draggedUser, setDraggedUser] = useState(null);
  const [dragSource, setDragSource] = useState(null); // 'pool' | 'apprentis' | 'responsables'

  useEffect(() => {
    loadUsers();
  }, [token, version]);

  const loadUsers = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await listUsers(token, { skip: 0, limit: 100 });
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err.message || "Erreur lors du chargement des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les utilisateurs par rôle
  const apprentis = users.filter(u => u.role === "apprenti");
  const responsables = users.filter(u => 
    ["tuteur_pedagogique", "maitre_apprentissage", "rh", "rh_entreprise"].includes(u.role)
  );

  // Filtrer ceux qui ne sont pas déjà sélectionnés
  const availableApprentis = apprentis.filter(a => 
    !selectedApprentis.find(s => s.id === a.id)
  );
  const availableResponsables = responsables.filter(r => 
    !selectedResponsables.find(s => s.id === r.id)
  );

  // Drag handlers
  const handleDragStart = (e, user, source) => {
    setDraggedUser(user);
    setDragSource(source);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDropApprentis = (e) => {
    e.preventDefault();
    if (!draggedUser) return;

    if (dragSource === 'pool' && draggedUser.role === 'apprenti') {
      setSelectedApprentis(prev => [...prev, draggedUser]);
    } else if (dragSource === 'responsables') {
      // Retirer des responsables, remettre dans le pool
      setSelectedResponsables(prev => prev.filter(u => u.id !== draggedUser.id));
    }

    setDraggedUser(null);
    setDragSource(null);
  };

  const handleDropResponsables = (e) => {
    e.preventDefault();
    if (!draggedUser) return;

    if (dragSource === 'pool' && draggedUser.role !== 'apprenti') {
      setSelectedResponsables(prev => [...prev, draggedUser]);
    } else if (dragSource === 'apprentis') {
      // Retirer des apprentis, remettre dans le pool
      setSelectedApprentis(prev => prev.filter(u => u.id !== draggedUser.id));
    }

    setDraggedUser(null);
    setDragSource(null);
  };

  const handleDropPool = (e) => {
    e.preventDefault();
    if (!draggedUser) return;

    // Retirer du panier approprié
    if (dragSource === 'apprentis') {
      setSelectedApprentis(prev => prev.filter(u => u.id !== draggedUser.id));
    } else if (dragSource === 'responsables') {
      setSelectedResponsables(prev => prev.filter(u => u.id !== draggedUser.id));
    }

    setDraggedUser(null);
    setDragSource(null);
  };

  const handleCreateRelations = async () => {
    if (selectedApprentis.length === 0) {
      setToast({ message: "Sélectionnez au moins un apprenti", type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    if (selectedResponsables.length === 0) {
      setToast({ message: "Sélectionnez au moins un responsable", type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setLoading(true);
    const createdRelations = [];
    
    // Mapping des rôles vers les types de relation attendus par l'API
    const roleToRelationType = {
      'tuteur_pedagogique': 'tuteur',
      'maitre_apprentissage': 'maitre',
      'rh': 'rh',
      'rh_entreprise': 'rh'
    };
    
    try {
      // Créer toutes les relations
      for (const apprenti of selectedApprentis) {
        for (const responsable of selectedResponsables) {
          const relationType = roleToRelationType[responsable.role];
          
          if (!relationType) {
            console.warn(`Type de relation inconnu pour le rôle: ${responsable.role}`);
            continue;
          }
          
          const payload = {
            apprenti_id: apprenti.id,
            responsable_id: responsable.id,
            relation_type: relationType
          };
          
          const result = await createRelation(token, payload);
          createdRelations.push(result);
        }
      }

      setToast({ 
        message: `${createdRelations.length} relation(s) créée(s) avec succès !`, 
        type: 'success' 
      });
      setTimeout(() => setToast(null), 3000);

      // Réinitialiser les paniers
      setSelectedApprentis([]);
      setSelectedResponsables([]);
      
    } catch (err) {
      // Rollback : supprimer les relations créées avant l'erreur
      console.error("Erreur lors de la création des relations:", err);
      const errorMessage = err.message || err.detail || "Erreur inconnue";
      setToast({ 
        message: `Erreur: ${errorMessage}. ${createdRelations.length > 0 ? `${createdRelations.length} relation(s) créée(s) avant l'erreur.` : ''}`, 
        type: 'error' 
      });
      setTimeout(() => setToast(null), 5000);
      
      // TODO: Implémenter la suppression des relations créées si besoin
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      'apprenti': 'Apprenti',
      'tuteur_pedagogique': 'Tuteur péd.',
      'maitre_apprentissage': 'Maître app.',
      'rh': 'RH',
      'rh_entreprise': 'RH Ent.'
    };
    return labels[role] || role;
  };

  const getRoleColor = (role) => {
    const colors = {
      'apprenti': '#f59e0b',
      'tuteur_pedagogique': '#3b82f6',
      'maitre_apprentissage': '#8b5cf6',
      'rh': '#10b981',
      'rh_entreprise': '#14b8a6'
    };
    return colors[role] || '#6b7280';
  };

  if (loading && users.length === 0) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="drag-drop-container">
      <div className="instructions">
        <h3>
          <TargetIcon className="icon-inline" />
          Assigner des responsables
        </h3>
        <p>Glissez-déposez les utilisateurs dans les paniers pour créer les relations</p>
      </div>

      {/* Pool d'utilisateurs disponibles */}
      <div 
        className="user-pool"
        onDragOver={handleDragOver}
        onDrop={handleDropPool}
      >
        <h4>
          <UsersIcon className="icon-inline" />
          Utilisateurs disponibles
        </h4>
        <div className="user-circles">
          {availableApprentis.map(user => (
            <div
              key={user.id}
              className="user-circle"
              draggable
              onDragStart={(e) => handleDragStart(e, user, 'pool')}
              style={{ borderColor: getRoleColor(user.role) }}
            >
              <div className="user-avatar" style={{ background: getRoleColor(user.role) }}>
                {(user.first_name?.[0] || user.email[0]).toUpperCase()}
              </div>
              <div className="user-name">{user.first_name || user.email}</div>
              <div className="user-role-badge" style={{ background: getRoleColor(user.role) }}>
                {getRoleLabel(user.role)}
              </div>
            </div>
          ))}
          {availableResponsables.map(user => (
            <div
              key={user.id}
              className="user-circle"
              draggable
              onDragStart={(e) => handleDragStart(e, user, 'pool')}
              style={{ borderColor: getRoleColor(user.role) }}
            >
              <div className="user-avatar" style={{ background: getRoleColor(user.role) }}>
                {(user.first_name?.[0] || user.email[0]).toUpperCase()}
              </div>
              <div className="user-name">{user.first_name || user.email}</div>
              <div className="user-role-badge" style={{ background: getRoleColor(user.role) }}>
                {getRoleLabel(user.role)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Paniers de sélection */}
      <div className="baskets-container">
        {/* Panier Apprentis */}
        <div 
          className="basket apprentis-basket"
          onDragOver={handleDragOver}
          onDrop={handleDropApprentis}
        >
          <h4>
            <AcademicCapIcon className="icon-inline" />
            Apprentis ({selectedApprentis.length})
          </h4>
          <div className="basket-content">
            {selectedApprentis.length === 0 ? (
              <div className="empty-message">Glissez des apprentis ici</div>
            ) : (
              <div className="user-circles">
                {selectedApprentis.map(user => (
                  <div
                    key={user.id}
                    className="user-circle selected"
                    draggable
                    onDragStart={(e) => handleDragStart(e, user, 'apprentis')}
                    style={{ borderColor: getRoleColor(user.role) }}
                  >
                    <div className="user-avatar" style={{ background: getRoleColor(user.role) }}>
                      {(user.first_name?.[0] || user.email[0]).toUpperCase()}
                    </div>
                    <div className="user-name">{user.first_name || user.email}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Panier Responsables */}
        <div 
          className="basket responsables-basket"
          onDragOver={handleDragOver}
          onDrop={handleDropResponsables}
        >
          <h4>
            <UserGroupIcon className="icon-inline" />
            Responsables ({selectedResponsables.length})
          </h4>
          <div className="basket-content">
            {selectedResponsables.length === 0 ? (
              <div className="empty-message">Glissez des responsables ici</div>
            ) : (
              <div className="user-circles">
                {selectedResponsables.map(user => (
                  <div
                    key={user.id}
                    className="user-circle selected"
                    draggable
                    onDragStart={(e) => handleDragStart(e, user, 'responsables')}
                    style={{ borderColor: getRoleColor(user.role) }}
                  >
                    <div className="user-avatar" style={{ background: getRoleColor(user.role) }}>
                      {(user.first_name?.[0] || user.email[0]).toUpperCase()}
                    </div>
                    <div className="user-name">{user.first_name || user.email}</div>
                    <div className="user-role-badge" style={{ background: getRoleColor(user.role) }}>
                      {getRoleLabel(user.role)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bouton de validation */}
      <div className="action-bar">
        <button 
          className="btn" 
          onClick={handleCreateRelations}
          disabled={loading || selectedApprentis.length === 0 || selectedResponsables.length === 0}
        >
          {loading ? "Création en cours..." : `Créer ${selectedApprentis.length * selectedResponsables.length} relation(s)`}
        </button>
        
        <button 
          className="btn danger" 
          onClick={() => {
            setSelectedApprentis([]);
            setSelectedResponsables([]);
          }}
          disabled={selectedApprentis.length === 0 && selectedResponsables.length === 0}
        >
          Réinitialiser
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {toast && (
        <div className={`action-toast ${toast.type}`}>
          <span className="icon" aria-hidden>
            {toast.type === 'success' ? (
              <CheckCircleIcon className="toast-icon" />
            ) : (
              <ExclamationCircleIcon className="toast-icon" />
            )}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
