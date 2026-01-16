import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getMyJournals, createJournal, updateJournal, deleteJournal, submitJournal } from '../api/journals';
import { getMyDeliverables, submitDeliverable } from '../api/deliverables';
import { createCalendarEvent } from '../api/calendar';
import {
  ChartIcon, DocumentIcon, PackageIcon, UserIcon, CalendarIcon,
  ClockIcon, CheckIcon, ListIcon, LoadingIcon, SaveIcon, AlertIcon, StarIcon
} from '../components/icons/Icons';
import { Users } from 'react-feather';
import '../components/icons/icons.css';
import '../styles/apprenti-dashboard.css';

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return 'Date non définie';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Date invalide';
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
};

const formatDateTime = (dateString) => {
  if (!dateString) return 'Non disponible';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Date invalide';
  return new Intl.DateTimeFormat('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};

export function ApprentiDashboard() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Lire la section depuis l'URL, par défaut 'overview'
  const activeSection = searchParams.get('section') || 'overview';
  const [journals, setJournals] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJournal, setSelectedJournal] = useState(null);
  const [editingJournal, setEditingJournal] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  
  // Form states
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    hours: 1,
  });
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Meeting modal states
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    description: '',
    start_date: '',
    start_time: '09:00',
    end_date: '',
    end_time: '10:00'
  });
  const [meetingSubmitting, setMeetingSubmitting] = useState(false);
  const [meetingError, setMeetingError] = useState(null);
  const [meetingSuccess, setMeetingSuccess] = useState(false);

  useEffect(() => {
    loadData();
  }, [token]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [journalsData, deliverablesData] = await Promise.all([
        getMyJournals(token),
        getMyDeliverables(token),
      ]);
      console.log('Livrables chargés:', deliverablesData);
      setJournals(journalsData || []);
      setDeliverables(deliverablesData || []);
    } catch (err) {
      setError('Erreur de chargement des données');
      console.error('Erreur loadData:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJournalSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingJournal) {
        await updateJournal(editingJournal.id, {
          date: new Date(formData.date).toISOString(),
          description: formData.description,
          hours: parseInt(formData.hours),
        }, token);
      } else {
        await createJournal({
          apprenti_id: user.id,
          date: new Date(formData.date).toISOString(),
          description: formData.description,
          hours: parseInt(formData.hours),
          status: 'draft'
        }, token);
      }
      
      setFormData({
        date: new Date().toISOString().split('T')[0],
        description: '',
        hours: 1,
      });
      
      setShowForm(false);
      setEditingJournal(null);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteJournal = async (journalId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce journal?')) return;
    try {
      await deleteJournal(journalId, token);
      await loadData();
      setSelectedJournal(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitJournal = async (journalId) => {
    setSubmittingId(`journal-${journalId}`);
    setSubmitError(null);
    try {
      const updated = await submitJournal(journalId, token);
      setJournals(journals.map(j => j.id === journalId ? updated : j));
      setSelectedJournal(null);
    } catch (err) {
      setSubmitError(err.message || "Erreur lors de la soumission");
      console.error(err);
    } finally {
      setSubmittingId(null);
    }
  };

  const handleSubmitDeliverable = async (deliverableId) => {
    setSubmittingId(`deliverable-${deliverableId}`);
    setSubmitError(null);
    try {
      const updated = await submitDeliverable(deliverableId, token);
      setDeliverables(deliverables.map(d => d.id === deliverableId ? updated : d));
    } catch (err) {
      setSubmitError(err.message || "Erreur lors de la soumission");
      console.error(err);
    } finally {
      setSubmittingId(null);
    }
  };

  const handleEditJournal = (journal) => {
    setEditingJournal(journal);
    setFormData({
      date: journal.date.split('T')[0],
      description: journal.description,
      hours: journal.hours,
    });
    setShowForm(true);
  };

  // Ouvrir le modal de création de réunion
  const openMeetingModal = () => {
    const today = new Date().toISOString().split('T')[0];
    setMeetingForm({
      title: '',
      description: '',
      start_date: today,
      start_time: '09:00',
      end_date: today,
      end_time: '10:00'
    });
    setMeetingError(null);
    setMeetingSuccess(false);
    setShowMeetingModal(true);
  };

  // Soumettre une réunion
  const handleMeetingSubmit = async (e) => {
    e.preventDefault();
    setMeetingSubmitting(true);
    setMeetingError(null);

    try {
      const startDateTime = new Date(`${meetingForm.start_date}T${meetingForm.start_time}:00`);
      const endDateTime = new Date(`${meetingForm.end_date}T${meetingForm.end_time}:00`);

      if (endDateTime <= startDateTime) {
        setMeetingError('La date/heure de fin doit être après la date/heure de début');
        setMeetingSubmitting(false);
        return;
      }

      await createCalendarEvent({
        title: meetingForm.title,
        description: meetingForm.description || null,
        event_type: 'meeting',
        start_date: startDateTime.toISOString(),
        end_date: endDateTime.toISOString(),
        is_all_day: false,
        location: null,
        meeting_link: null
      }, token);

      setMeetingSuccess(true);
      setTimeout(() => {
        setShowMeetingModal(false);
        setMeetingSuccess(false);
      }, 1500);
    } catch (err) {
      console.error('Erreur création réunion:', err);
      setMeetingError('Erreur lors de la création de la réunion');
    } finally {
      setMeetingSubmitting(false);
    }
  };

  const stats = {
    totalJournals: journals.length,
    hoursWorked: journals.reduce((sum, j) => sum + (j.hours || 0), 0),
    draftJournals: journals.filter(j => j.status === 'draft').length,
    approvedJournals: journals.filter(j => j.status === 'approved').length,
    deliverables: deliverables.length,
    deliverablesDone: deliverables.filter(d => d.status === 'approved' || d.status === 'reviewed').length,
  };

  if (loading) {
    return <div className="loading"><LoadingIcon className="icon icon-loading" /> Chargement de votre tableau de bord...</div>;
  }

  return (
    <div className="apprenti-dashboard-full">
      {error && <div className="alert alert-error">{error}</div>}

      {/* Content Sections */}
      <div className="section-content">

        {/* Overview Section */}
        {activeSection === 'overview' && (
          <div className="section-view overview">
            <div className="welcome-section">
              <div className="welcome-content">
                <h1>Bienvenue, {user?.first_name}!</h1>
                <p>Gérez votre parcours de formation et suivez votre progression</p>
              </div>
              <div className="welcome-actions">
                <button className="btn-meeting" onClick={openMeetingModal}>
                  <Users size={16} /> Planifier une réunion
                </button>
                <span className="meta-item"><CalendarIcon /> {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
            </div>

            {/* Main Stats Grid */}
            <div className="stats-grid-main">
              <div className="stat-card primary">
                <div className="stat-header">
                  <div className="stat-icon"><DocumentIcon /></div>
                  <span className="stat-label">Journaux</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.totalJournals}</div>
                  <div className="stat-details">
                    <span className="detail-badge draft">{stats.draftJournals} brouillons</span>
                    <span className="detail-badge approved">{stats.approvedJournals} approuvés</span>
                  </div>
                </div>
              </div>

              <div className="stat-card primary">
                <div className="stat-header">
                  <div className="stat-icon"><ClockIcon /></div>
                  <span className="stat-label">Heures travaillées</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.hoursWorked}h</div>
                  <div className="stat-details">Total de vos formations</div>
                </div>
              </div>

              <div className="stat-card primary">
                <div className="stat-header">
                  <div className="stat-icon"><PackageIcon /></div>
                  <span className="stat-label">Livrables</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.deliverablesDone}/{stats.deliverables}</div>
                  <div className="stat-details">Complétés</div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{width: `${stats.deliverables > 0 ? (stats.deliverablesDone / stats.deliverables) * 100 : 0}%`}}></div>
                  </div>
                </div>
              </div>

              <div className="stat-card primary">
                <div className="stat-header">
                  <div className="stat-icon"><CheckIcon /></div>
                  <span className="stat-label">Taux de réussite</span>
                </div>
                <div className="stat-content">
                  <div className="stat-value">{stats.deliverables > 0 ? Math.round((stats.deliverablesDone / stats.deliverables) * 100) : 0}%</div>
                  <div className="stat-details">De vos livrables</div>
                </div>
              </div>
            </div>

            {/* Recent Activity Section */}
            {journals.length > 0 && (
              <div className="activity-container">
                <div className="activity-section">
                  <div className="section-title">
                    <h2><ListIcon /> Derniers journaux</h2>
                    <button 
                      className="view-all-btn"
                      onClick={() => navigate('/learner?section=journals')}
                    >
                      Voir tous →
                    </button>
                  </div>
                  <div className="recent-list">
                    {journals.slice(0, 3).map(journal => (
                      <div key={journal.id} className="recent-item">
                        <div className="recent-left">
                          <div className="recent-date">{formatDate(journal.date)}</div>
                          <div className="recent-desc">{journal.description.substring(0, 100)}{journal.description.length > 100 ? '...' : ''}</div>
                        </div>
                        <div className="recent-right">
                          <div className="recent-hours"><ClockIcon /> {journal.hours}h</div>
                          <span className={`badge badge-${journal.status}`}>{journal.status === 'draft' ? 'Brouillon' : 'Approuvé'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {deliverables.length > 0 && (
                  <div className="activity-section">
                    <div className="section-title">
                      <h2><PackageIcon /> Livrables en cours</h2>
                      <button 
                        className="view-all-btn"
                        onClick={() => navigate('/learner?section=deliverables')}
                      >
                        Voir tous →
                      </button>
                    </div>
                    <div className="deliverables-mini">
                      {deliverables.slice(0, 2).map(deliverable => {
                        // Calcul du pourcentage de complétion basé sur le statut
                        const getCompletionPercentage = (status) => {
                          const statusMap = {
                            'draft': 0,
                            'pending': 25,
                            'submitted': 50,
                            'reviewed': 75,
                            'approved': 100,
                            'rejected': 0
                          };
                          return statusMap[status] || 0;
                        };
                        
                        const completion = deliverable.completion_percentage || getCompletionPercentage(deliverable.status);
                        
                        return (
                          <div key={deliverable.id} className="deliverable-mini-card">
                            <div className="deliverable-title">{deliverable.title || deliverable.name}</div>
                            <div className="deliverable-progress">
                              <div className="progress-bar mini">
                                <div className="progress-fill" style={{width: `${completion}%`}}></div>
                              </div>
                              <span className="progress-percent">{completion}%</span>
                            </div>
                            <span className={`badge badge-${deliverable.status}`}>
                              {deliverable.status === 'approved' ? '✓ Complété' : 
                               deliverable.status === 'reviewed' ? 'Révisé' :
                               deliverable.status === 'submitted' ? 'Soumis' : 'En cours'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Empty State */}
            {journals.length === 0 && (
              <div className="empty-state">
                <div className="empty-icon">📚</div>
                <h3>Commencez votre journée de formation!</h3>
                <p>Vous n'avez pas encore créé de journal. Ajoutez votre première entrée pour commencer à suivre votre progression.</p>
                <button 
                  className="btn-primary"
                  onClick={() => navigate('/learner?section=journals')}
                >
                  ➕ Créer mon premier journal
                </button>
              </div>
            )}
          </div>
        )}

        {/* Journals Section */}
        {activeSection === 'journals' && (
          <div className="section-view journals">
            <div className="section-header">
              <div>
                <h1>Journaux de Formation</h1>
                <p className="subtitle">Gérez et consultez vos journaux de formation</p>
              </div>
              <button 
                className="btn-add"
                onClick={() => {
                  setEditingJournal(null);
                  setFormData({ date: new Date().toISOString().split('T')[0], description: '', hours: 1 });
                  setShowForm(!showForm);
                }}
              >
                {showForm ? '✕ Fermer' : '+ Ajouter un journal'}
              </button>
            </div>

            {submitError && <p style={{ color: '#dc2626', marginBottom: 12 }}>❌ {submitError}</p>}
              </button>
            </div>

            {showForm && (
              <form onSubmit={handleJournalSubmit} className="journal-form">
                <h3>{editingJournal ? 'Modifier' : 'Ajouter'} un journal</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Date *</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({...formData, date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Heures de travail *</label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      max="12"
                      value={formData.hours}
                      onChange={(e) => setFormData({...formData, hours: e.target.value})}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Description de l'activité *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Décrivez vos activités, apprentissages et observations..."
                    rows="5"
                    required
                  />
                </div>
                <div className="form-actions">
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? <><LoadingIcon className="icon-loading" /> Enregistrement...</> : <><SaveIcon /> Enregistrer</>}
                  </button>
                  <button type="button" onClick={() => { setShowForm(false); setEditingJournal(null); }} className="btn-secondary">
                    Annuler
                  </button>
                </div>
              </form>
            )}

            {journals.length === 0 ? (
              <div className="empty-state">
                <p className="empty-icon">📭</p>
                <p>Aucun journal créé</p>
                <p className="empty-detail">Commencez à documenter votre formation dès maintenant!</p>
              </div>
            ) : (
              <div className="journals-grid">
                {journals.map(journal => (
                  <div 
                    key={journal.id} 
                    className="journal-card"
                    onClick={() => setSelectedJournal(selectedJournal?.id === journal.id ? null : journal)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="journal-card-header">
                      <div className="journal-card-date">{formatDate(journal.date)}</div>
                      <span className={`badge badge-${journal.status}`}>{journal.status}</span>
                    </div>
                    <div className="journal-card-hours"><ClockIcon /> {journal.hours}h</div>
                    <p className="journal-card-desc">{journal.description}</p>
                    
                    {selectedJournal?.id === journal.id && (
                      <div className="journal-actions">
                        <button onClick={(e) => { e.stopPropagation(); handleEditJournal(journal); }} className="btn-small">Modifier</button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteJournal(journal.id); }} className="btn-small btn-danger">Supprimer</button>
                        {journal.status === 'draft' && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleSubmitJournal(journal.id); }} 
                            disabled={submittingId === `journal-${journal.id}`}
                            className="btn-small"
                            style={{ backgroundColor: '#3b82f6', color: 'white' }}
                          >
                            {submittingId === `journal-${journal.id}` ? '⏳ Soumission...' : '📤 Soumettre'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Deliverables Section */}
        {activeSection === 'deliverables' && (
          <div className="section-view deliverables">
            <h1>Mes Livrables</h1>
            <p className="subtitle">Consultez et gérez vos livrables de formation</p>

            {submitError && <p style={{ color: '#dc2626', marginBottom: 12 }}>❌ {submitError}</p>}

            {deliverables.length === 0 ? (
              <div className="empty-state">
                <p className="empty-icon"><PackageIcon className="icon-xl" /></p>
                <p>Aucun livrable assigné</p>
                <p className="empty-detail">Vos livrables apparaîtront ici une fois assignés</p>
              </div>
            ) : (
              <>
                <div className="progress-section">
                  <h3>Progression globale</h3>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{width: `${(stats.deliverablesDone / stats.deliverables) * 100}%`}}
                    ></div>
                  </div>
                  <p className="progress-text">{stats.deliverablesDone} / {stats.deliverables} livrables complétés</p>
                </div>

                <div className="deliverables-grid">
                  {deliverables.map(d => {
                    // Traduction des statuts
                    const getStatusLabel = (status) => {
                      const labels = {
                        'draft': 'Brouillon',
                        'pending': 'En attente',
                        'submitted': 'Soumis',
                        'reviewed': 'Révisé',
                        'approved': '✓ Approuvé',
                        'rejected': '✗ Rejeté'
                      };
                      return labels[status] || status;
                    };
                    
                    return (
                      <div key={d.id} className="deliverable-card">
                        <div className="deliverable-header">
                          <h3>{d.title}</h3>
                          <span className={`badge badge-${d.status}`}>{getStatusLabel(d.status)}</span>
                        </div>
                        <p className="deliverable-desc">{d.description || 'Aucune description'}</p>
                        <div className="deliverable-meta">
                          {d.submitted_date && <span><CalendarIcon /> Soumis: {formatDate(d.submitted_date)}</span>}
                          {d.reviewed_date && <span><CheckIcon /> Révisé: {formatDate(d.reviewed_date)}</span>}
                          {d.file_name && <span><DocumentIcon /> {d.file_name}</span>}
                        </div>
                        {d.status === 'draft' && (
                          <button 
                            onClick={() => handleSubmitDeliverable(d.id)} 
                            disabled={submittingId === `deliverable-${d.id}`}
                            style={{
                              marginTop: 12,
                              padding: '8px 16px',
                              backgroundColor: '#3b82f6',
                              color: 'white',
                              border: 'none',
                              borderRadius: 4,
                              cursor: submittingId === `deliverable-${d.id}` ? 'not-allowed' : 'pointer',
                              opacity: submittingId === `deliverable-${d.id}` ? 0.6 : 1,
                              fontWeight: 'bold'
                            }}
                          >
                            {submittingId === `deliverable-${d.id}` ? '⏳ Soumission...' : '📤 Soumettre'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Profile Section */}
        {activeSection === 'profile' && (
          <div className="section-view profile">
            <h1>Mon Profil</h1>
            <p className="subtitle">Vos informations personnelles</p>

            <div className="profile-grid">
              <div className="profile-card">
                <h3>Informations Générales</h3>
                <div className="profile-item">
                  <label>Nom complet</label>
                  <p>{user?.first_name} {user?.last_name}</p>
                </div>
                <div className="profile-item">
                  <label>Email</label>
                  <p>{user?.email}</p>
                </div>
                <div className="profile-item">
                  <label>Téléphone</label>
                  <p>{user?.phone || 'Non renseigné'}</p>
                </div>
                <div className="profile-item">
                  <label>Rôle</label>
                  <p>{user?.role}</p>
                </div>
              </div>

              <div className="profile-card">
                <h3>Informations d'Inscription</h3>
                <div className="profile-item">
                  <label>Date d'inscription</label>
                  <p>{formatDateTime(user?.created_at)}</p>
                </div>
                <div className="profile-item">
                  <label>Statut du compte</label>
                  <p>{user?.is_temp_password ? <><AlertIcon /> Mot de passe temporaire</> : <><CheckIcon /> Compte actif</>}</p>
                </div>
                <div className="profile-item">
                  <label>Dernier accès</label>
                  <p>{user?.last_login_at ? formatDateTime(user.last_login_at) : 'Première connexion'}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal création de réunion */}
      {showMeetingModal && (
        <div className="meeting-modal-backdrop" onClick={() => setShowMeetingModal(false)}>
          <div className="meeting-modal" onClick={e => e.stopPropagation()}>
            <div className="meeting-modal-header">
              <h3><Users size={20} /> Planifier une réunion</h3>
              <button className="btn-close-modal" onClick={() => setShowMeetingModal(false)}>×</button>
            </div>

            {meetingSuccess ? (
              <div className="meeting-success">
                <CheckIcon className="icon-success" />
                <p>Réunion créée avec succès !</p>
                <p className="success-detail">Votre tuteur et maître d'apprentissage pourront la voir et ajouter le lien Teams.</p>
              </div>
            ) : (
              <form onSubmit={handleMeetingSubmit} className="meeting-form">
                {meetingError && <div className="alert alert-error">{meetingError}</div>}

                <div className="form-group">
                  <label>Titre de la réunion *</label>
                  <input
                    type="text"
                    value={meetingForm.title}
                    onChange={(e) => setMeetingForm({...meetingForm, title: e.target.value})}
                    placeholder="Ex: Point mensuel, Revue de projet..."
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Date de début *</label>
                    <input
                      type="date"
                      value={meetingForm.start_date}
                      onChange={(e) => setMeetingForm({...meetingForm, start_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Heure de début *</label>
                    <input
                      type="time"
                      value={meetingForm.start_time}
                      onChange={(e) => setMeetingForm({...meetingForm, start_time: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Date de fin *</label>
                    <input
                      type="date"
                      value={meetingForm.end_date}
                      onChange={(e) => setMeetingForm({...meetingForm, end_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Heure de fin *</label>
                    <input
                      type="time"
                      value={meetingForm.end_time}
                      onChange={(e) => setMeetingForm({...meetingForm, end_time: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Description (optionnel)</label>
                  <textarea
                    value={meetingForm.description}
                    onChange={(e) => setMeetingForm({...meetingForm, description: e.target.value})}
                    placeholder="Ordre du jour, points à aborder..."
                    rows={3}
                  />
                </div>

                <div className="form-actions">
                  <button type="button" className="btn-secondary" onClick={() => setShowMeetingModal(false)}>
                    Annuler
                  </button>
                  <button type="submit" className="btn-primary" disabled={meetingSubmitting}>
                    {meetingSubmitting ? <><LoadingIcon className="icon-loading" /> Création...</> : 'Créer la réunion'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
