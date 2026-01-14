import { useState } from 'react';
import { createComment, updateComment, deleteComment } from '../../api/comments';
import './CommentsSection.css';

/**
 * Composant réutilisable pour afficher et gérer les commentaires
 * Utilisé pour les journaux et les livrables (MA3)
 * 
 * @param {number} targetId - ID du journal ou livrable
 * @param {string} targetType - 'journal' ou 'deliverable'
 * @param {array} initialComments - Commentaires initiaux
 * @param {string} token - Token d'authentification
 * @param {object} currentUser - Utilisateur actuel
 * @param {function} onCommentAdded - Callback après ajout de commentaire
 */
const CommentsSection = ({ 
  targetId, 
  targetType = 'journal', 
  initialComments = [], 
  token, 
  currentUser,
  onCommentAdded
}) => {
  const [comments, setComments] = useState(initialComments);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [error, setError] = useState(null);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setSubmittingComment(true);
      setError(null);
      
      const payload = {
        content: newComment,
        ...(targetType === 'journal' ? { journal_id: targetId } : { deliverable_id: targetId })
      };
      
      const newCommentData = await createComment(payload, token);
      setComments([...comments, newCommentData]);
      setNewComment('');
      
      if (onCommentAdded) {
        onCommentAdded(newCommentData);
      }
    } catch (err) {
      console.error('Erreur lors de l\'ajout du commentaire:', err);
      setError('Impossible d\'ajouter le commentaire');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleEditComment = async (commentId) => {
    if (!editingContent.trim()) return;

    try {
      const updatedComment = await updateComment(commentId, { content: editingContent }, token);
      setComments(comments.map(c => c.id === commentId ? updatedComment : c));
      setEditingCommentId(null);
      setEditingContent('');
    } catch (err) {
      console.error('Erreur lors de la modification:', err);
      setError('Impossible de modifier le commentaire');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce commentaire ?')) return;

    try {
      await deleteComment(commentId, token);
      setComments(comments.filter(c => c.id !== commentId));
    } catch (err) {
      console.error('Erreur lors de la suppression:', err);
      setError('Impossible de supprimer le commentaire');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const canEditComment = (comment) => {
    return currentUser && (comment.author_id === currentUser.id || currentUser.role === 'coordinatrice');
  };

  return (
    <div className="comments-section">
      <div className="comments-header">
        <h4>
          <span className="comments-icon">💬</span>
          Commentaires ({comments.length})
        </h4>
      </div>

      {error && <div className="comments-error">{error}</div>}

      {/* Liste des commentaires */}
      <div className="comments-list">
        {comments.length === 0 ? (
          <div className="no-comments">
            <p>Aucun commentaire pour le moment. Soyez le premier à commenter!</p>
          </div>
        ) : (
          comments.map(comment => (
            <div key={comment.id} className="comment-item">
              <div className="comment-header">
                <div className="comment-author">
                  <strong>{comment.author?.first_name} {comment.author?.last_name}</strong>
                  <span className="comment-role">{comment.author?.role}</span>
                </div>
                <span className="comment-date">{formatDate(comment.created_at)}</span>
              </div>

              {editingCommentId === comment.id ? (
                <div className="comment-edit">
                  <textarea
                    value={editingContent}
                    onChange={(e) => setEditingContent(e.target.value)}
                    className="comment-textarea"
                  />
                  <div className="comment-actions">
                    <button 
                      className="btn-save"
                      onClick={() => handleEditComment(comment.id)}
                    >
                      Enregistrer
                    </button>
                    <button 
                      className="btn-cancel"
                      onClick={() => setEditingCommentId(null)}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="comment-content">{comment.content}</p>
                  {canEditComment(comment) && (
                    <div className="comment-actions">
                      <button 
                        className="btn-edit"
                        onClick={() => {
                          setEditingCommentId(comment.id);
                          setEditingContent(comment.content);
                        }}
                        title="Modifier"
                      >
                        ✏️ Modifier
                      </button>
                      <button 
                        className="btn-delete"
                        onClick={() => handleDeleteComment(comment.id)}
                        title="Supprimer"
                      >
                        🗑️ Supprimer
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* Formulaire pour ajouter un commentaire */}
      <form className="comment-form" onSubmit={handleAddComment}>
        <div className="form-group">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Ajouter un commentaire pour donner un feedback..."
            rows="3"
            disabled={submittingComment}
            className="comment-input"
          />
        </div>
        <button
          type="submit"
          className="btn-submit"
          disabled={submittingComment || !newComment.trim()}
        >
          {submittingComment ? '⏳ Envoi...' : '💬 Commenter'}
        </button>
      </form>
    </div>
  );
};

export default CommentsSection;
