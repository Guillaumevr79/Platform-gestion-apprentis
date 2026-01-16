import { useState, useEffect } from 'react';
import { 
  getApprentiCompetences, 
  getApprentiCompetencesSummary,
  createCompetence,
  updateCompetence 
} from '../../api/competences';
import { Edit } from 'react-feather';
import './CompetencesList.css';

/**
 * Liste et évaluation des compétences d'un apprenti (MA4)
 */
const CompetencesList = ({ apprentiId, token }) => {
  const [competences, setCompetences] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCompetence, setEditingCompetence] = useState(null);
  const [formData, setFormData] = useState({
    competence_name: '',
    competence_category: 'Technique',
    level: 3,
    max_level: 5,
    comments: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token && apprentiId) {
      loadCompetences();
      loadSummary();
    }
  }, [apprentiId, token]);

  const loadCompetences = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getApprentiCompetences(apprentiId, token);
      setCompetences(data);
    } catch (err) {
      console.error('Erreur lors du chargement des compétences:', err);
      setError('Impossible de charger les compétences');
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const data = await getApprentiCompetencesSummary(apprentiId, token);
      setSummary(data);
    } catch (err) {
      console.error('Erreur lors du chargement du résumé:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingCompetence) {
        await updateCompetence(editingCompetence.id, formData, token);
      } else {
        await createCompetence({ ...formData, apprenti_id: apprentiId }, token);
      }
      setShowForm(false);
      setEditingCompetence(null);
      resetForm();
      loadCompetences();
      loadSummary();
    } catch (err) {
      console.error('Erreur lors de la sauvegarde:', err);
      alert('Erreur lors de la sauvegarde de la compétence');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (competence) => {
    setEditingCompetence(competence);
    setFormData({
      competence_name: competence.competence_name,
      competence_category: competence.competence_category || 'Technique',
      level: competence.level,
      max_level: competence.max_level,
      comments: competence.comments || ''
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      competence_name: '',
      competence_category: 'Technique',
      level: 3,
      max_level: 5,
      comments: ''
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

  const getLevelColor = (level, maxLevel) => {
    const percentage = (level / maxLevel) * 100;
    if (percentage >= 80) return '#27ae60';
    if (percentage >= 60) return '#f39c12';
    if (percentage >= 40) return '#e67e22';
    return '#e74c3c';
  };

  const renderProgressBar = (level, maxLevel) => {
    const percentage = (level / maxLevel) * 100;
    return (
      <div className="progress-bar">
        <div 
          className="progress-fill" 
          style={{ 
            width: `${percentage}%`,
            backgroundColor: getLevelColor(level, maxLevel)
          }}
        />
        <span className="progress-label">{level}/{maxLevel}</span>
      </div>
    );
  };

  if (loading) {
    return <div className="loading">Chargement des compétences...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="competences-container">
      <div className="competences-header">
        <h2>Grille de compétences</h2>
        <button 
          className="btn-add" 
          onClick={() => {
            setEditingCompetence(null);
            resetForm();
            setShowForm(true);
          }}
        >
          + Ajouter une compétence
        </button>
      </div>

      {/* Résumé */}
      {summary && summary.categories && summary.categories.length > 0 && (
        <div className="summary-section">
          <h3>Résumé par catégorie</h3>
          <div className="summary-grid">
            {summary.categories.map((cat, index) => (
              <div key={index} className="summary-card">
                <h4>{cat.category}</h4>
                <div className="summary-stats">
                  <div className="stat">
                    <span className="stat-label">Moyenne</span>
                    <span className="stat-value">{cat.average_level.toFixed(1)}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Compétences</span>
                    <span className="stat-value">{cat.count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulaire */}
      {showForm && (
        <div className="form-modal">
          <div className="form-content">
            <div className="form-header">
              <h3>{editingCompetence ? 'Modifier' : 'Ajouter'} une compétence</h3>
              <button className="btn-close" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nom de la compétence *</label>
                <input
                  type="text"
                  value={formData.competence_name}
                  onChange={(e) => setFormData({...formData, competence_name: e.target.value})}
                  required
                  placeholder="Ex: Développement Backend"
                />
              </div>
              <div className="form-group">
                <label>Catégorie</label>
                <select
                  value={formData.competence_category}
                  onChange={(e) => setFormData({...formData, competence_category: e.target.value})}
                >
                  <option value="Technique">Technique</option>
                  <option value="Comportemental">Comportemental</option>
                  <option value="Métier">Métier</option>
                  <option value="Transverse">Transverse</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Niveau *</label>
                  <input
                    type="number"
                    value={formData.level}
                    onChange={(e) => setFormData({...formData, level: parseInt(e.target.value)})}
                    min="0"
                    max={formData.max_level}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Niveau max</label>
                  <input
                    type="number"
                    value={formData.max_level}
                    onChange={(e) => setFormData({...formData, max_level: parseInt(e.target.value)})}
                    min="1"
                    max="10"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Commentaires</label>
                <textarea
                  value={formData.comments}
                  onChange={(e) => setFormData({...formData, comments: e.target.value})}
                  rows="3"
                  placeholder="Commentaires sur l'évaluation..."
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowForm(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn-submit" disabled={submitting}>
                  {submitting ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Liste des compétences */}
      {competences.length === 0 ? (
        <div className="no-data">
          <p>Aucune compétence évaluée pour cet apprenti.</p>
          <p>Cliquez sur "Ajouter une compétence" pour commencer.</p>
        </div>
      ) : (
        <div className="competences-list">
          {competences.map(competence => (
            <div key={competence.id} className="competence-card">
              <div className="competence-header">
                <div>
                  <h4>{competence.competence_name}</h4>
                  <span className="competence-category">{competence.competence_category}</span>
                </div>
                <button className="btn-edit" onClick={() => handleEdit(competence)}>
                  <Edit size={16} />
                </button>
              </div>
              {renderProgressBar(competence.level, competence.max_level)}
              {competence.comments && (
                <div className="competence-comments">{competence.comments}</div>
              )}
              <div className="competence-footer">
                <span>Évalué le {formatDate(competence.evaluation_date)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetencesList;
