import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getResponsableApprentis } from '../../api/relations';
import TutorApprentis from '../dashboard/TutorApprentis';
import JournalsList from './JournalsList';
import DeliverablesList from './DeliverablesList';
import CompetencesList from './CompetencesList';
import NewCompetenceView from './NewCompetenceView';
import CalendarView from './CalendarView';
import MAStatistics from './MAStatistics';
import './MADashboard.css';

/**
 * Dashboard du Maître d'Apprentissage (MA)
 * 
 * Composant principal permettant aux maîtres d'apprentissage de :
 * - Consulter la liste de leurs apprentis assignés
 * - Visualiser les journaux de formation des apprentis
 * - Accéder aux livrables et compétences
 * - Gérer les évaluations des apprentis
 * - Consulter le calendrier scolaire
 * 
 * Fonctionnalités principales :
 * - Recherche dynamique des apprentis par nom ou email
 * - Toggle entre vue liste et vue grille
 * - Affichage des statistiques (total, actifs, inactifs)
 * - Accessibilité complète (ARIA attributes)
 * - Interface responsive sur tous les appareils
 * 
 * @component
 * @returns {JSX.Element} Dashboard avec onglets et contenu dynamique
 */
const MADashboard = () => {
  const { user, token } = useAuth();
  const [apprentis, setApprentis] = useState([]);
  const [selectedApprenti, setSelectedApprenti] = useState(null);
  const [activeTab, setActiveTab] = useState('apprentis'); // apprentis, journals, deliverables, competences, new-competences, calendar
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('selector'); // selector ou cards

  useEffect(() => {
    if (token && user) {
      loadApprentis();
    }
  }, [token, user]);

  const loadApprentis = async () => {
    try {
      setLoading(true);
      // Utiliser l'endpoint existant pour récupérer les apprentis du responsable
      const mesApprentis = await getResponsableApprentis(token, user.id);
      setApprentis(mesApprentis || []);
      
      // Sélectionner le premier apprenti par défaut
      if (mesApprentis && mesApprentis.length > 0 && !selectedApprenti) {
        setSelectedApprenti(mesApprentis[0]);
      }
    } catch (err) {
      console.error('Erreur lors du chargement des apprentis:', err);
      setError('Impossible de charger vos apprentis');
    } finally {
      setLoading(false);
    }
  };

  const handleApprentiChange = (apprenti) => {
    console.log('Changement d\'apprenti:', apprenti);
    setSelectedApprenti(apprenti);
  };

  // Filtrer les apprentis selon la recherche
  const filteredApprentis = apprentis.filter(a => {
    const fullName = `${a.first_name} ${a.last_name}`.toLowerCase();
    const email = a.email.toLowerCase();
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || email.includes(query);
  });

  // Log pour debug
  useEffect(() => {
    console.log('selectedApprenti updated:', selectedApprenti);
  }, [selectedApprenti]);

  if (loading) {
    return (
      <div className="ma-dashboard">
        <div className="loading">
          <svg className="spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width="40" height="40">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ma-dashboard">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  if (apprentis.length === 0) {
    return (
      <div className="ma-dashboard">
        <div className="ma-dashboard-header">
          <h2>Suivi des Apprentis</h2>
        </div>
        <div className="no-apprentis">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{marginBottom: '1rem', opacity: 0.5}}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          <h3>Aucun apprenti assigné</h3>
          <p>Vous n'avez pas encore d'apprentis assignés.</p>
          <p>Contactez la coordinatrice pour être assigné à des apprentis.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ma-dashboard">
      <div className="ma-dashboard-header">
        <div className="header-top">
          <h2>Suivi des Apprentis</h2>
          <div className="view-toggle">
            <button 
              className={`view-btn ${viewMode === 'selector' ? 'active' : ''}`}
              onClick={() => setViewMode('selector')}
              title="Vue liste"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="8" y1="6" x2="21" y2="6"></line>
                <line x1="8" y1="12" x2="21" y2="12"></line>
                <line x1="8" y1="18" x2="21" y2="18"></line>
                <line x1="3" y1="6" x2="3.01" y2="6"></line>
                <line x1="3" y1="12" x2="3.01" y2="12"></line>
                <line x1="3" y1="18" x2="3.01" y2="18"></line>
              </svg>
            </button>
            <button 
              className={`view-btn ${viewMode === 'cards' ? 'active' : ''}`}
              onClick={() => setViewMode('cards')}
              title="Vue grille"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
            </button>
          </div>
        </div>

        {viewMode === 'selector' ? (
          <div className="apprenti-selector">
            <div className="search-box">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
              <input
                type="text"
                placeholder="Rechercher un apprenti..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button className="clear-search" onClick={() => setSearchQuery('')}>✕</button>
              )}
            </div>
            <select
              className="apprenti-select"
              value={selectedApprenti?.id?.toString() || ''}
              onChange={(e) => {
                const selectedId = e.target.value;
                const apprenti = filteredApprentis.find(a => a.id.toString() === selectedId);
                if (apprenti) {
                  handleApprentiChange(apprenti);
                }
              }}
            >
              <option value="">Sélectionner un apprenti</option>
              {filteredApprentis.map(apprenti => (
                <option key={apprenti.id} value={apprenti.id.toString()}>
                  {apprenti.first_name} {apprenti.last_name} - {apprenti.email}
                </option>
              ))}
            </select>
            <span className="apprenti-count">
              {filteredApprentis.length}/{apprentis.length}
            </span>
          </div>
        ) : (
          <div className="apprenti-search">
            <div className="search-box">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
              <input
                type="text"
                placeholder="Rechercher un apprenti..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button className="clear-search" onClick={() => setSearchQuery('')}>✕</button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Onglets */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'apprentis' ? 'active' : ''}`}
          onClick={() => setActiveTab('apprentis')}
          role="tab"
          aria-selected={activeTab === 'apprentis'}
          aria-controls="apprentis-panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          Mes apprentis
          {viewMode === 'cards' && <span className="tab-count">{filteredApprentis.length}</span>}
        </button>
        <button
          className={`tab ${activeTab === 'journals' ? 'active' : ''}`}
          onClick={() => setActiveTab('journals')}
          role="tab"
          aria-selected={activeTab === 'journals'}
          aria-controls="journals-panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          Journaux de formation
        </button>
        <button
          className={`tab ${activeTab === 'deliverables' ? 'active' : ''}`}
          onClick={() => setActiveTab('deliverables')}
          role="tab"
          aria-selected={activeTab === 'deliverables'}
          aria-controls="deliverables-panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
          </svg>
          Livrables
        </button>
        <button
          className={`tab ${activeTab === 'competences' ? 'active' : ''}`}
          onClick={() => setActiveTab('competences')}
          role="tab"
          aria-selected={activeTab === 'competences'}
          aria-controls="competences-panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          Compétences (ancien)
        </button>
        <button
          className={`tab ${activeTab === 'new-competences' ? 'active' : ''}`}
          onClick={() => setActiveTab('new-competences')}
          role="tab"
          aria-selected={activeTab === 'new-competences'}
          aria-controls="new-competences-panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
          Évaluations
        </button>
        <button
          className={`tab ${activeTab === 'calendar' ? 'active' : ''}`}
          onClick={() => setActiveTab('calendar')}
          role="tab"
          aria-selected={activeTab === 'calendar'}
          aria-controls="calendar-panel"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          Calendrier école
        </button>
      </div>

      {/* Contenu des onglets */}
      <div className="tab-content" role="tabpanel" id={`${activeTab}-panel`}>
        {activeTab === 'apprentis' && (
          <>
            <MAStatistics apprentis={filteredApprentis} selectedApprenti={selectedApprenti} />
            {viewMode === 'cards' ? (
            <div className="apprentis-grid">
              {filteredApprentis.length > 0 ? (
                filteredApprentis.map(apprenti => (
                  <div
                    key={apprenti.id}
                    className={`apprenti-card ${selectedApprenti?.id === apprenti.id ? 'selected' : ''}`}
                    onClick={() => handleApprentiChange(apprenti)}
                  >
                    <div className="apprenti-card-header">
                      <div className="apprenti-avatar">
                        {apprenti.first_name?.charAt(0)}{apprenti.last_name?.charAt(0)}
                      </div>
                      <div className="apprenti-info">
                        <h3>{apprenti.first_name} {apprenti.last_name}</h3>
                        <p>{apprenti.email}</p>
                      </div>
                    </div>
                    {selectedApprenti?.id === apprenti.id && (
                      <div className="card-footer">
                        <span className="selected-badge">Sélectionné</span>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="no-results">
                  <p>Aucun apprenti trouvé</p>
                </div>
              )}
            </div>
          ) : (
            <TutorApprentis />
          )}
          </>
        )}
        {activeTab === 'journals' && selectedApprenti && (
          <JournalsList key={`journals-${selectedApprenti.id}`} apprentiId={selectedApprenti.id} token={token} />
        )}
        {activeTab === 'journals' && !selectedApprenti && (
          <div className="empty-state">
            <p>Sélectionnez un apprenti pour voir ses journaux</p>
          </div>
        )}
        {activeTab === 'deliverables' && selectedApprenti && (
          <DeliverablesList key={`deliverables-${selectedApprenti.id}`} apprentiId={selectedApprenti.id} token={token} />
        )}
        {activeTab === 'deliverables' && !selectedApprenti && (
          <div className="empty-state">
            <p>Sélectionnez un apprenti pour voir ses livrables</p>
          </div>
        )}
        {activeTab === 'competences' && selectedApprenti && (
          <CompetencesList key={`competences-${selectedApprenti.id}`} apprentiId={selectedApprenti.id} token={token} />
        )}
        {activeTab === 'competences' && !selectedApprenti && (
          <div className="empty-state">
            <p>Sélectionnez un apprenti pour voir ses compétences</p>
          </div>
        )}
        {activeTab === 'new-competences' && selectedApprenti && (
          <NewCompetenceView key={`new-competences-${selectedApprenti.id}`} apprentiId={selectedApprenti.id} token={token} />
        )}
        {activeTab === 'new-competences' && !selectedApprenti && (
          <div className="empty-state">
            <p>Sélectionnez un apprenti pour voir ses évaluations</p>
          </div>
        )}
        {activeTab === 'calendar' && selectedApprenti && (
          <CalendarView key={`calendar-${selectedApprenti.id}`} apprentiId={selectedApprenti.id} token={token} userRole={user?.role} />
        )}
        {activeTab === 'calendar' && !selectedApprenti && (
          <div className="empty-state">
            <p>Sélectionnez un apprenti pour voir son calendrier</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MADashboard;
