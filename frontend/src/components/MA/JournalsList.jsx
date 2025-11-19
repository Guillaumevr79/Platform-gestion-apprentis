import { useState, useEffect } from 'react';
import { getApprentiJournals } from '../../api/journals';
import { getJournalComments, createComment } from '../../api/comments';
import './JournalsList.css';

/**
 * Liste des journaux de formation d'un apprenti (MA1)
 */
const JournalsList = ({ apprentiId, token }) => {
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJournal, setSelectedJournal] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (token && apprentiId) {
      loadJournals();
    }
  }, [apprentiId, token]);

  const loadJournals = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getApprentiJournals(apprentiId, token);
      setJournals(data);
    } catch (err) {
      console.error('Erreur lors du chargement des journaux:', err);
      setError('Impossible de charger les journaux');
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async (journalId) => {
    try {
      const data = await getJournalComments(journalId, token);
      setComments(data);
    } catch (err) {
      console.error('Erreur lors du chargement des commentaires:', err);
    }
  };

  const handleJournalClick = (journal) => {
    setSelectedJournal(journal);
    loadComments(journal.id);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setSubmittingComment(true);
      await createComment({
        content: newComment,
        journal_id: selectedJournal.id
      }, token);
      setNewComment('');
      loadComments(selectedJournal.id);
    } catch (err) {
      console.error('Erreur lors de l\'ajout du commentaire:', err);
      alert('Erreur lors de l\'ajout du commentaire');
    } finally {
      setSubmittingComment(false);
    }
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
      draft: { label: 'Brouillon', class: 'status-draft' },
      submitted: { label: 'Soumis', class: 'status-submitted' },
      validated: { label: 'Validé', class: 'status-validated' }
    };
    const badge = badges[status] || badges.draft;
    return <span className={`status-badge ${badge.class}`}>{badge.label}</span>;
  };

  if (loading) {
    return <div className="loading">Chargement des journaux...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (journals.length === 0) {
    return (
      <div className="no-data">
        <p>Aucun journal de formation disponible pour cet apprenti.</p>
      </div>
    );
  }

  return (
    <div className="journals-container">
      <div className="journals-list">
        <h2>Journaux de formation ({journals.length})</h2>
        <div className="journals-grid">
          {journals.map(journal => (
            <div
              key={journal.id}
              className={`journal-card ${selectedJournal?.id === journal.id ? 'selected' : ''}`}
              onClick={() => handleJournalClick(journal)}
            >
              <div className="journal-header">
                <div className="journal-date">📅 {formatDate(journal.date)}</div>
                {getStatusBadge(journal.status)}
              </div>
              <div className="journal-hours">⏱️ {journal.hours}h</div>
              <div className="journal-description">
                {journal.description.substring(0, 150)}
                {journal.description.length > 150 ? '...' : ''}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedJournal && (
        <div className="journal-detail">
          <div className="detail-header">
            <h3>Détails du journal</h3>
            <button
              className="btn-close"
              onClick={() => setSelectedJournal(null)}
            >
              ✕
            </button>
          </div>

          <div className="detail-content">
            <div className="detail-row">
              <strong>Date :</strong> {formatDate(selectedJournal.date)}
            </div>
            <div className="detail-row">
              <strong>Durée :</strong> {selectedJournal.hours} heures
            </div>
            <div className="detail-row">
              <strong>Statut :</strong> {getStatusBadge(selectedJournal.status)}
            </div>
            <div className="detail-row">
              <strong>Description :</strong>
              <p>{selectedJournal.description}</p>
            </div>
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
    </div>
  );
};

export default JournalsList;
