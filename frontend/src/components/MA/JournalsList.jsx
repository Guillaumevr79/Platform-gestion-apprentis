import { useState, useEffect } from 'react';
import { getApprentiJournals } from '../../api/journals';
import { getJournalComments, createComment } from '../../api/comments';
import { Calendar } from 'react-feather';
import CommentsSection from './CommentsSection';
import './JournalsList.css';

/**
 * Liste des journaux de formation d'un apprenti (MA1)
 */
const JournalsList = ({ apprentiId, token }) => {
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJournal, setSelectedJournal] = useState(null);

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

  const handleJournalClick = (journal) => {
    setSelectedJournal(journal);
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
                <div className="journal-date">
                  <Calendar size={14} />
                </div>
                {getStatusBadge(journal.status)}
              </div>
              <div className="journal-description">
                {journal.description ? journal.description.substring(0, 150) : 'Aucune description'}
                {journal.description && journal.description.length > 150 ? '...' : ''}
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
              <strong>Statut :</strong> {getStatusBadge(selectedJournal.status)}
            </div>
            <div className="detail-row">
              <strong>Description :</strong>
              <p>{selectedJournal.description}</p>
            </div>
          </div>

          <div className="comments-section">
            <CommentsSection
              targetId={selectedJournal.id}
              targetType="journal"
              initialComments={[]}
              token={token}
              currentUser={{}}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default JournalsList;
