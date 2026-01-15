import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { apiFetch } from "../api/client";
import { getDepositStatus } from "../api/admin.js";
import { Calendar } from 'react-feather';
import "../styles/journals.css";

export function JournalsPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJournal, setSelectedJournal] = useState(null);
  const [depositStatus, setDepositStatus] = useState(null);

  useEffect(() => {
    if (token) {
      fetchJournals();
      fetchDepositStatus();
    }
  }, [token]);

  const fetchDepositStatus = async () => {
    try {
      const status = await getDepositStatus('journal');
      setDepositStatus(status);
    } catch (err) {
      console.error('Erreur lors de la récupération du statut des zones de dépôt:', err);
    }
  };

  const fetchJournals = async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/journals/my-journals", { token });
      setJournals(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="journals-page">
        <div className="loading">Chargement des journaux...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="journals-page">
        <div className="error-message">Erreur : {error}</div>
      </div>
    );
  }

  return (
    <div className="journals-page">
      <div className="page-header">
        <h1>Mes Journaux de Formation</h1>
        <p>Remplissez vos journaux et suivez vos périodes</p>
      </div>

      {depositStatus && !depositStatus.is_open && (
        <div className="alert alert-error" style={{ marginTop: '12px' }}>
          {depositStatus.message || `Les dépôts sont actuellement fermés (${depositStatus.zone_name || 'zone'}).`}
        </div>
      )}

      {journals.length === 0 ? (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          <h3>Aucun journal disponible</h3>
          <p>Votre coordinatrice n'a pas encore créé de journaux pour votre promotion</p>
        </div>
      ) : (
        <div className="journals-grid">
          {journals.map((journal) => (
            <div
              key={journal.id}
              className="journal-card"
              onClick={() => setSelectedJournal(journal)}
              style={{ cursor: 'pointer' }}
            >
              <div className="journal-header">
                <h3>{journal.template_title || `Journal du ${new Date(journal.date).toLocaleDateString("fr-FR")}`}</h3>
                <span className={`status-badge ${journal.status || 'draft'}`}>
                  {journal.status === 'validated' ? 'Validé' :
                   journal.status === 'submitted' ? 'Soumis' : 'Brouillon'}
                </span>
              </div>
              <p className="journal-content">
                {journal.description?.substring(0, 150) || "Aucune période renseignée"}
                {journal.description?.length > 150 && '...'}
              </p>
              <div className="journal-footer">
                {journal.deadline && (
                  <span className="journal-deadline">
                    <Calendar size={16} />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedJournal && (
        <div className="modal-overlay" onClick={() => setSelectedJournal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedJournal.template_title || "Détails du Journal"}</h2>
              <button className="close-btn" onClick={() => setSelectedJournal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <strong>Date :</strong> {new Date(selectedJournal.date).toLocaleDateString("fr-FR")}
              </div>
              {selectedJournal.deadline && (
                <div className="detail-row">
                  <strong>Échéance :</strong> {new Date(selectedJournal.deadline).toLocaleDateString("fr-FR")}
                </div>
              )}
              <div className="detail-row">
                <strong>Statut :</strong>{' '}
                <span className={`status-badge ${selectedJournal.status}`}>
                  {selectedJournal.status === 'validated' ? 'Validé' :
                   selectedJournal.status === 'submitted' ? 'Soumis' : 'Brouillon'}
                </span>
              </div>
              {selectedJournal.template_description && (
                <div className="detail-row">
                  <strong>Consignes :</strong>
                  <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                    {selectedJournal.template_description}
                  </p>
                </div>
              )}
              <div className="detail-row">
                <strong>Vos périodes :</strong>
                <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                  {selectedJournal.description || "Aucune période renseignée"}
                </p>
              </div>
              <div className="detail-row">
                <small className="text-muted">
                  Créé le {new Date(selectedJournal.created_at).toLocaleString("fr-FR")}
                  {selectedJournal.updated_at && selectedJournal.updated_at !== selectedJournal.created_at &&
                    ` • Modifié le ${new Date(selectedJournal.updated_at).toLocaleString("fr-FR")}`
                  }
                </small>
              </div>
            </div>
            <div className="modal-footer">
              {selectedJournal.status === 'draft' && (depositStatus && depositStatus.can_modify === false ? (
                <button className="btn primary" disabled title={depositStatus.message || 'Modification non autorisée'}>
                  Éditer (fermé)
                </button>
              ) : (
                <button
                  className="btn primary"
                  onClick={() => navigate(`/learner/journals/${selectedJournal.id}/edit`)}
                >
                  Éditer
                </button>
              ))}
              <button className="btn ghost" onClick={() => setSelectedJournal(null)}>Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
