import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { listUsers } from "../../api/users";
import { getApprentiResponsables, deleteRelation } from "../../api/relations";
import { 
  UnlinkIcon,
  CheckCircleIcon,
  ExclamationCircleIcon
} from "../icons/Icons";
import "./UnassignRelations.css";

export default function UnassignRelations({ version }) {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedApprentis, setSelectedApprentis] = useState([]);
  const [relationsData, setRelationsData] = useState({}); // { apprentiId: [relations] }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [expandedApprentis, setExpandedApprentis] = useState(new Set());
  const [confirmDelete, setConfirmDelete] = useState(null); // { relationId, apprentiId, responsableName }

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

  const apprentis = users.filter(u => u.role === "apprenti");

  const toggleApprentiSelection = (apprenti) => {
    setSelectedApprentis(prev => {
      const isSelected = prev.find(a => a.id === apprenti.id);
      if (isSelected) {
        // Désélectionner
        const newSet = new Set(expandedApprentis);
        newSet.delete(apprenti.id);
        setExpandedApprentis(newSet);
        
        // Retirer les relations de cet apprenti
        const newRelations = { ...relationsData };
        delete newRelations[apprenti.id];
        setRelationsData(newRelations);
        
        return prev.filter(a => a.id !== apprenti.id);
      } else {
        // Sélectionner et charger ses relations
        loadApprentiRelations(apprenti.id);
        const newSet = new Set(expandedApprentis);
        newSet.add(apprenti.id);
        setExpandedApprentis(newSet);
        
        return [...prev, apprenti];
      }
    });
  };

  const loadApprentiRelations = async (apprentiId) => {
    try {
      const relations = await getApprentiResponsables(token, apprentiId);
      setRelationsData(prev => ({
        ...prev,
        [apprentiId]: relations
      }));
    } catch (err) {
      console.error("Erreur lors du chargement des relations:", err);
      setToast({ 
        message: `Erreur: ${err.message}`, 
        type: 'error' 
      });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDeleteRelation = (relationId, apprentiId, responsableName) => {
    setConfirmDelete({ relationId, apprentiId, responsableName });
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    
    const { relationId, apprentiId, responsableName } = confirmDelete;
    setConfirmDelete(null);
    setLoading(true);
    
    try {
      await deleteRelation(token, relationId);
      
      setToast({ 
        message: `Relation avec ${responsableName} supprimée avec succès !`, 
        type: 'success' 
      });
      setTimeout(() => setToast(null), 3000);

      // Recharger les relations de cet apprenti
      await loadApprentiRelations(apprentiId);
      
    } catch (err) {
      console.error("Erreur lors de la suppression:", err);
      setToast({ 
        message: `Erreur: ${err.message}`, 
        type: 'error' 
      });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  const cancelDelete = () => {
    setConfirmDelete(null);
  };

  const getRoleLabel = (role) => {
    const labels = {
      'tuteur': 'Tuteur pédagogique',
      'maitre': "Maître d'apprentissage",
      'rh': 'RH'
    };
    return labels[role] || role;
  };

  const getRoleColor = (relationType) => {
    const colors = {
      'tuteur': '#3b82f6',
      'maitre': '#8b5cf6',
      'rh': '#10b981'
    };
    return colors[relationType] || '#6b7280';
  };

  if (loading && users.length === 0) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="unassign-container">
      <div className="instructions">
        <h3>
          <UnlinkIcon className="icon-inline" />
          Désassigner des responsables
        </h3>
        <p>Sélectionnez un ou plusieurs apprentis pour voir et supprimer leurs relations</p>
      </div>

      {/* Liste des apprentis */}
      <div className="apprentis-grid">
        {apprentis.map(apprenti => {
          const isSelected = selectedApprentis.find(a => a.id === apprenti.id);
          const relations = relationsData[apprenti.id] || [];
          
          return (
            <div 
              key={apprenti.id} 
              className={`apprenti-card ${isSelected ? 'selected' : ''}`}
            >
              <div 
                className="apprenti-header"
                onClick={() => toggleApprentiSelection(apprenti)}
              >
                <div className="apprenti-avatar" style={{ background: '#f59e0b' }}>
                  {(apprenti.first_name?.[0] || apprenti.email[0]).toUpperCase()}
                </div>
                <div className="apprenti-info">
                  <div className="apprenti-name">
                    {apprenti.first_name} {apprenti.last_name}
                  </div>
                  <div className="apprenti-email">{apprenti.email}</div>
                </div>
                <div className="apprenti-toggle">
                  {isSelected ? '−' : '+'}
                </div>
              </div>

              {isSelected && (
                <div className="relations-list">
                  {relations.length === 0 ? (
                    <div className="no-relations">
                      Aucune relation assignée
                    </div>
                  ) : (
                    <div className="relations-items">
                      {relations.map((rel) => (
                        <div key={rel.user.id} className="relation-item">
                          <div className="responsable-info">
                            <div 
                              className="responsable-avatar" 
                              style={{ background: getRoleColor(rel.relation_type) }}
                            >
                              {(rel.user.first_name?.[0] || rel.user.email[0]).toUpperCase()}
                            </div>
                            <div className="responsable-details">
                              <div className="responsable-name">
                                {rel.user.first_name} {rel.user.last_name}
                              </div>
                              <div 
                                className="relation-type-badge" 
                                style={{ background: getRoleColor(rel.relation_type) }}
                              >
                                {getRoleLabel(rel.relation_type)}
                              </div>
                            </div>
                          </div>
                          <button
                            className="btn-delete"
                            onClick={() => handleDeleteRelation(
                              rel.relation_id,
                              apprenti.id,
                              `${rel.user.first_name} ${rel.user.last_name}`
                            )}
                            disabled={loading}
                            title="Supprimer cette relation"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"></polyline>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              <line x1="10" y1="11" x2="10" y2="17"></line>
                              <line x1="14" y1="11" x2="14" y2="17"></line>
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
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

      {/* Modal de confirmation */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={cancelDelete}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <ExclamationCircleIcon className="modal-icon-warning" />
              <h3>Confirmer la suppression</h3>
            </div>
            <div className="modal-body">
              <p>Voulez-vous vraiment supprimer la relation avec <strong>{confirmDelete.responsableName}</strong> ?</p>
              <p className="modal-warning">Cette action est irréversible.</p>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={cancelDelete}>
                Annuler
              </button>
              <button className="btn-danger" onClick={confirmDeleteAction}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
