import React, { useState } from 'react';
import { CompetenceGrid, EvaluationForm } from '../Shared';
import './NewCompetenceView.css';

/**
 * Vue complète du nouveau système de compétences
 * Affiche la grille + formulaire d'évaluation
 * Pour Tuteur/MA/RH
 */
const NewCompetenceView = ({ apprentiId, token }) => {
  const [showEvalForm, setShowEvalForm] = useState(false);
  const [selectedSemester, setSelectedSemester] = useState('S1');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleEvaluationSaved = () => {
    setShowEvalForm(false);
    // Force refresh de la grille
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="new-competence-view">
      {/* Header avec actions */}
      <div className="view-header">
        <h3>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '8px'}}>
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
          </svg>
          Nouveau Système d'Évaluation
        </h3>
        <div className="view-actions">
          <select 
            className="semester-select"
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
          >
            <option value="S1">Semestre 1</option>
            <option value="S2">Semestre 2</option>
            <option value="S3">Semestre 3</option>
          </select>
          <button 
            className="btn-evaluate"
            onClick={() => setShowEvalForm(!showEvalForm)}
          >
            {showEvalForm ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
                Annuler
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                Évaluer une compétence
              </>
            )}
          </button>
        </div>
      </div>

      {/* Formulaire d'évaluation (conditionnel) */}
      {showEvalForm && (
        <div className="eval-form-section">
          <EvaluationForm
            apprentiId={apprentiId}
            semester={selectedSemester}
            onSave={handleEvaluationSaved}
            onCancel={() => setShowEvalForm(false)}
          />
        </div>
      )}

      {/* Grille de compétences */}
      <div className="grid-section">
        <CompetenceGrid 
          key={refreshKey}
          apprentiId={apprentiId} 
          semester={selectedSemester}
        />
      </div>

      {/* Info système */}
      <div className="system-info">
        <div className="info-card">
          <span className="info-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </span>
          <div className="info-content">
            <strong>Nouveau système de compétences</strong>
            <p>Évaluez vos apprentis sur des compétences standardisées. La grille est partagée par tous les évaluateurs (Tuteur, MA, RH, Coordinatrice).</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewCompetenceView;
