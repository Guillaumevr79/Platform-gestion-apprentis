import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getApprentiGrid } from '../../api/competenceEvaluations';
import './CompetenceGrid.css';

/**
 * Grille de compétences d'un apprenti
 * Affiche tous les templates avec les évaluations de chaque évaluateur
 * @param {Object} props
 * @param {number} props.apprentiId - ID de l'apprenti
 * @param {string} props.semester - Semestre optionnel (S1, S2, S3)
 */
const CompetenceGrid = ({ apprentiId, semester = null }) => {
  const { token } = useAuth();
  const [gridData, setGridData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSemester, setSelectedSemester] = useState(semester || 'all');

  useEffect(() => {
    const fetchGrid = async () => {
      try {
        setLoading(true);
        const params = selectedSemester !== 'all' ? { semester: selectedSemester } : {};
        const data = await getApprentiGrid(apprentiId, params, token);
        setGridData(data);
        setError(null);
      } catch (err) {
        console.error('Erreur chargement grille:', err);
        setError('Impossible de charger la grille de compétences');
      } finally {
        setLoading(false);
      }
    };

    if (apprentiId && token) {
      fetchGrid();
    }
  }, [apprentiId, selectedSemester, token]);

  const renderStars = (rating) => {
    if (!rating) return <span className="no-rating">-</span>;
    
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={`star ${i <= rating ? 'filled' : 'unfilled'}`}>
          ★
        </span>
      );
    }
    return <div className="stars-display">{stars}</div>;
  };

  const getEvaluatorLabel = (evaluator) => {
    if (!evaluator) return 'Non évalué';
    
    const roleLabels = {
      'tuteur_pedagogique': 'Tuteur',
      'maitre_apprentissage': 'MA',
      'rh_entreprise': 'RH',
      'coordinatrice': 'Coord.'
    };
    
    const roleLabel = roleLabels[evaluator.role] || evaluator.role;
    return `${evaluator.first_name} ${evaluator.last_name} (${roleLabel})`;
  };

  if (loading) {
    return <div className="competence-grid loading">Chargement de la grille...</div>;
  }

  if (error) {
    return <div className="competence-grid error">{error}</div>;
  }

  if (!gridData) {
    return <div className="competence-grid empty">Aucune donnée disponible</div>;
  }

  // Vérifier que rows existe et n'est pas vide
  if (!gridData.rows || gridData.rows.length === 0) {
    return (
      <div className="competence-grid empty">
        <p>Aucune compétence à afficher pour ce semestre.</p>
        <p className="hint">Les templates doivent être créés par la coordinatrice.</p>
      </div>
    );
  }

  // Grouper par catégorie avec protection
  const groupedRows = gridData.rows.reduce((acc, row) => {
    // Vérifier que row existe
    if (!row || !row.template_category) {
      console.warn('Row invalide détectée:', row);
      return acc;
    }
    
    const category = row.template_category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(row);
    return acc;
  }, {});

  return (
    <div className="competence-grid">
      <div className="grid-header">
        <h3>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '8px'}}>
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          Grille de Compétences
        </h3>
        <div className="grid-controls">
          <div className="semester-filter">
            <label>Semestre:</label>
            <select 
              value={selectedSemester} 
              onChange={(e) => setSelectedSemester(e.target.value)}
            >
              <option value="all">Tous</option>
              <option value="S1">S1</option>
              <option value="S2">S2</option>
              <option value="S3">S3</option>
            </select>
          </div>
        </div>
      </div>

      {/* Statistiques */}
      {(gridData.total_competences !== undefined) && (
        <div className="grid-stats">
          <div className="stat-card">
            <div className="stat-value">{gridData.total_competences}</div>
            <div className="stat-label">Compétences totales</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{gridData.evaluated_count || 0}</div>
            <div className="stat-label">Évaluations</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {gridData.average_rating 
                ? gridData.average_rating.toFixed(1) + '/5'
                : 'N/A'}
            </div>
            <div className="stat-label">Moyenne</div>
          </div>
        </div>
      )}

      {/* Grille par catégorie */}
      <div className="categories-grid">
        {Object.entries(groupedRows).map(([category, rows]) => (
          <div key={category} className="category-block">
            <h4 className="category-header">{category}</h4>
            <div className="competences-list">
              {rows
                .sort((a, b) => a.display_order - b.display_order)
                .map(row => (
                  <div key={row.template_id} className="competence-row">
                    <div className="competence-info">
                      <div className="competence-name">
                        {row.template_name}
                      </div>
                      {row.template_description && (
                        <div className="competence-description">
                          {row.template_description}
                        </div>
                      )}
                    </div>

                    <div className="evaluations-section">
                      {row.evaluations.length === 0 ? (
                        <div className="no-evaluation">
                          <span className="no-eval-icon">⚪</span>
                          <span className="no-eval-text">Pas encore évalué</span>
                        </div>
                      ) : (
                        <div className="evaluations-list">
                          {row.evaluations.map(evaluation => (
                            <div key={evaluation.id} className="evaluation-item">
                              <div className="evaluator-info">
                                <span className="evaluator-name">
                                  {getEvaluatorLabel(evaluation.evaluator)}
                                </span>
                                <span className="eval-semester">{evaluation.semester}</span>
                              </div>
                              <div className="rating-display">
                                {renderStars(evaluation.rating)}
                              </div>
                              {evaluation.comments && (
                                <div className="eval-comments">
                                  💬 {evaluation.comments}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {Object.keys(groupedRows).length === 0 && (
        <div className="empty-grid">
          <p>Aucune compétence trouvée pour ce semestre</p>
        </div>
      )}
    </div>
  );
};

export default CompetenceGrid;
