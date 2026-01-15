import { useState, useEffect } from 'react';
import { getApprentiDeliverables, approveDeliverable, rejectDeliverable, resetDeliverable } from '../../api/deliverables';
import { getDeliverableComments, createComment } from '../../api/comments';
import { downloadFile } from '../../utils/fileDownload';
import ConfirmModal from '../common/ConfirmModal';
import './DeliverablesList.css';

/**
 * Liste des livrables d'un apprenti (MA2)
 * 
 * Permissions :
 * - Apprenti & Coordinatrice : peuvent créer/uploader des livrables (PDF)
 * - Tuteur/MA/RH : peuvent approuver/rejeter/réévaluer/commenter (lecture seule des fichiers)
 * - Apprenti : NE PEUT PAS éditer après soumission
 */
const DeliverablesList = ({ apprentiId, token }) => {
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDeliverable, setSelectedDeliverable] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  
  // États pour les modales de confirmation
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    confirmText: '',
    confirmStyle: 'primary'
  });

  useEffect(() => {
    if (token && apprentiId) {
      loadDeliverables();
    }
  }, [apprentiId, token]);

  const loadDeliverables = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getApprentiDeliverables(apprentiId, token);
      setDeliverables(data);
    } catch (err) {
      console.error('Erreur lors du chargement des livrables:', err);
      setError('Impossible de charger les livrables');
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async (deliverableId) => {
    try {
      const data = await getDeliverableComments(deliverableId, token);
      setComments(data);
    } catch (err) {
      console.error('Erreur lors du chargement des commentaires:', err);
    }
  };

  const handleDeliverableClick = (deliverable) => {
    setSelectedDeliverable(deliverable);
    loadComments(deliverable.id);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setSubmittingComment(true);
      await createComment({
        content: newComment,
        deliverable_id: selectedDeliverable.id
      }, token);
      setNewComment('');
      loadComments(selectedDeliverable.id);
    } catch (err) {
      console.error('Erreur lors de l\'ajout du commentaire:', err);
      alert('Erreur lors de l\'ajout du commentaire');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleApprove = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Approuver le livrable',
      message: 'Êtes-vous sûr de vouloir approuver ce livrable ? Cette action validera définitivement le travail de l\'apprenti.',
      confirmText: 'Approuver',
      confirmStyle: 'primary',
      onConfirm: async () => {
        try {
          setUpdatingStatus(true);
          await approveDeliverable(selectedDeliverable.id, token);
          // Recharger les livrables pour mettre à jour la liste
          await loadDeliverables();
          // Mettre à jour le livrable sélectionné
          const updated = deliverables.find(d => d.id === selectedDeliverable.id);
          if (updated) {
            setSelectedDeliverable({ ...updated, status: 'approved' });
          }
        } catch (err) {
          console.error('Erreur lors de l\'approbation:', err);
          alert('Erreur lors de l\'approbation du livrable');
        } finally {
          setUpdatingStatus(false);
        }
      }
    });
  };

  const handleReject = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Rejeter le livrable',
      message: 'Êtes-vous sûr de vouloir rejeter ce livrable ? L\'apprenti devra le corriger et le soumettre à nouveau.',
      confirmText: 'Rejeter',
      confirmStyle: 'danger',
      onConfirm: async () => {
        try {
          setUpdatingStatus(true);
          await rejectDeliverable(selectedDeliverable.id, token);
          // Recharger les livrables pour mettre à jour la liste
          await loadDeliverables();
          // Mettre à jour le livrable sélectionné
          const updated = deliverables.find(d => d.id === selectedDeliverable.id);
          if (updated) {
            setSelectedDeliverable({ ...updated, status: 'rejected' });
          }
        } catch (err) {
          console.error('Erreur lors du rejet:', err);
          alert('Erreur lors du rejet du livrable');
        } finally {
          setUpdatingStatus(false);
        }
      }
    });
  };

  const handleReset = () => {
    const isApproved = selectedDeliverable.status === 'approved';
    const message = isApproved 
      ? 'Êtes-vous sûr de vouloir remettre ce livrable approuvé à l\'état initial (soumis) ? Cela annulera l\'approbation et permettra une nouvelle évaluation.'
      : 'Êtes-vous sûr de vouloir remettre ce livrable rejeté à l\'état initial (soumis) ? Cela permettra de le réévaluer à nouveau.';
    
    setConfirmModal({
      isOpen: true,
      title: 'Réévaluer le livrable',
      message: message,
      confirmText: 'Réévaluer',
      confirmStyle: 'warning',
      onConfirm: async () => {
        try {
          setUpdatingStatus(true);
          await resetDeliverable(selectedDeliverable.id, token);
          // Recharger les livrables pour mettre à jour la liste
          await loadDeliverables();
          // Mettre à jour le livrable sélectionné
          const updated = deliverables.find(d => d.id === selectedDeliverable.id);
          if (updated) {
            setSelectedDeliverable({ ...updated, status: 'submitted' });
          }
        } catch (err) {
          console.error('Erreur lors de la réinitialisation:', err);
          alert('Erreur lors de la réinitialisation du livrable');
        } finally {
          setUpdatingStatus(false);
        }
      }
    });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric' 
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      submitted: { 
        label: 'Soumis', 
        class: 'status-submitted', 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
      },
      reviewed: { 
        label: 'Reviewé', 
        class: 'status-reviewed', 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
      },
      approved: { 
        label: 'Approuvé', 
        class: 'status-approved', 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><polyline points="20 6 9 17 4 12"></polyline></svg>
      },
      rejected: { 
        label: 'Rejeté', 
        class: 'status-rejected', 
        icon: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
      }
    };
    const badge = badges[status] || badges.submitted;
    return (
      <span className={`status-badge ${badge.class}`}>
        {badge.icon} {badge.label}
      </span>
    );
  };

  const getFileIcon = (fileType) => {
    const icons = {
      pdf: '📄',
      docx: '📝',
      xlsx: '📊',
      pptx: '📽️',
      zip: '📦'
    };
    return icons[fileType] || '📎';
  };

  if (loading) {
    return <div className="loading">Chargement des livrables...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (deliverables.length === 0) {
    return (
      <div className="no-data">
        <p>Aucun livrable disponible pour cet apprenti.</p>
      </div>
    );
  }

  return (
    <div className="deliverables-container">
      <div className="deliverables-list">
        <h2>Livrables ({deliverables.length})</h2>
        <div className="deliverables-grid">
          {deliverables.map(deliverable => (
            <div
              key={deliverable.id}
              className={`deliverable-card ${selectedDeliverable?.id === deliverable.id ? 'selected' : ''}`}
              onClick={() => handleDeliverableClick(deliverable)}
            >
              <div className="deliverable-header">
                <h3>{deliverable.title}</h3>
                {getStatusBadge(deliverable.status)}
              </div>
              <div className="deliverable-meta">
                <span>📅 {formatDate(deliverable.submitted_date)}</span>
                {deliverable.file_type && (
                  <span>{getFileIcon(deliverable.file_type)} {deliverable.file_type.toUpperCase()}</span>
                )}
              </div>
              {deliverable.description && (
                <div className="deliverable-description">
                  {deliverable.description.substring(0, 100)}
                  {deliverable.description.length > 100 ? '...' : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {selectedDeliverable && (
        <div className="deliverable-detail">
          <div className="detail-header">
            <h3>Détails du livrable</h3>
            <button
              className="btn-close"
              onClick={() => setSelectedDeliverable(null)}
            >
              ✕
            </button>
          </div>

          <div className="detail-content">
            <div className="detail-row">
              <strong>Titre :</strong>
              <p>{selectedDeliverable.title}</p>
            </div>
            <div className="detail-row">
              <strong>Statut :</strong>
              {getStatusBadge(selectedDeliverable.status)}
            </div>
            <div className="detail-row">
              <strong>Date de soumission :</strong> {formatDate(selectedDeliverable.submitted_date)}
            </div>
            {selectedDeliverable.reviewed_date && (
              <div className="detail-row">
                <strong>Date de révision :</strong> {formatDate(selectedDeliverable.reviewed_date)}
              </div>
            )}
            {selectedDeliverable.description && (
              <div className="detail-row">
                <strong>Description :</strong>
                <p>{selectedDeliverable.description}</p>
              </div>
            )}
            {selectedDeliverable.file_url && (
              <div className="detail-row">
                <strong>Fichier :</strong>
                <button
                  onClick={async (e) => {
                    e.preventDefault();
                    try {
                      await downloadFile(selectedDeliverable.file_url, selectedDeliverable.file_name, token);
                    } catch (err) {
                      alert('Erreur lors du téléchargement du fichier');
                    }
                  }}
                  className="file-link"
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    color: 'var(--primary-color)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                    font: 'inherit'
                  }}
                >
                  {getFileIcon(selectedDeliverable.file_type)} {selectedDeliverable.file_name || 'Télécharger'}
                </button>
              </div>
            )}
          </div>

          {/* Boutons d'actions MA */}
          <div className="action-buttons">
            {/* Boutons Approuver/Rejeter - affichés si le livrable n'est pas en état final */}
            {selectedDeliverable.status !== 'approved' && selectedDeliverable.status !== 'rejected' && (
              <>
                <button
                  className="btn-approve"
                  onClick={handleApprove}
                  disabled={updatingStatus}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>{updatingStatus ? 'Traitement...' : 'Approuver'}</span>
                </button>
                <button
                  className="btn-reject"
                  onClick={handleReject}
                  disabled={updatingStatus}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                  <span>{updatingStatus ? 'Traitement...' : 'Rejeter'}</span>
                </button>
              </>
            )}
            
            {/* Bouton Réévaluer - affiché si le livrable est rejeté OU approuvé */}
            {(selectedDeliverable.status === 'rejected' || selectedDeliverable.status === 'approved') && (
              <button
                className="btn-reset"
                onClick={handleReset}
                disabled={updatingStatus}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path>
                  <path d="M21 3v5h-5"></path>
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path>
                  <path d="M3 21v-5h5"></path>
                </svg>
                <span>{updatingStatus ? 'Traitement...' : 'Réévaluer'}</span>
              </button>
            )}
          </div>

          <div className="comments-section">
            <h4>Commentaires ({comments.length})</h4>
            <div className="comments-list">
              {comments.map(comment => (
                <div key={comment.id} className="comment">
                  <div className="comment-header">
                    <strong>{comment.author?.prenom} {comment.author?.nom}</strong>
                    <span className="comment-date">{formatDate(comment.created_at)}</span>
                  </div>
                  <p>{comment.content}</p>
                </div>
              ))}
            </div>

            <form className="comment-form" onSubmit={handleAddComment}>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Ajouter un commentaire..."
                rows="3"
                disabled={submittingComment}
              />
              <button
                type="submit"
                className="btn-submit"
                disabled={submittingComment || !newComment.trim()}
              >
                {submittingComment ? 'Envoi...' : 'Commenter'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modale de confirmation */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmStyle={confirmModal.confirmStyle}
      />
    </div>
  );
};

export default DeliverablesList;
