import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { listTemplatesBySemester } from '../../api/competenceTemplates';
import { createEvaluation, updateEvaluation } from '../../api/competenceEvaluations';
import './EvaluationForm.css';

/**
 * Formulaire d'évaluation de compétences
 * Permet aux tuteurs/MA/RH/coordinatrice d'évaluer un apprenti
 * @param {Object} props
 * @param {number} props.apprentiId - ID de l'apprenti à évaluer
 * @param {string} props.semester - Semestre (S1, S2, S3)
 * @param {Object} props.existingEvaluation - Évaluation existante (pour modification)
 * @param {Function} props.onSave - Callback après sauvegarde
 * @param {Function} props.onCancel - Callback annulation
 */
const EvaluationForm = ({ 
  apprentiId, 
  semester = 'S1', 
  existingEvaluation = null,
  onSave,
  onCancel 
}) => {
  const { token } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    existingEvaluation?.competence_template_id || ''
  );
  const [rating, setRating] = useState(existingEvaluation?.rating || 0);
  const [comments, setComments] = useState(existingEvaluation?.comments || '');
  const [hoveredRating, setHoveredRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Charger les templates du semestre
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const data = await listTemplatesBySemester(semester, token);
        setTemplates(data.filter(t => t.is_active));
      } catch (err) {
        console.error('Erreur chargement templates:', err);
        setError('Impossible de charger les compétences');
      }
    };

    if (token && semester) {
      fetchTemplates();
    }
  }, [semester, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedTemplateId || rating === 0) {
      setError('Veuillez sélectionner une compétence et une note');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const evaluationData = {
        competence_template_id: parseInt(selectedTemplateId),
        apprenti_id: apprentiId,
        rating,
        semester,
        comments: comments.trim() || undefined
      };

      let result;
      if (existingEvaluation) {
        // Mise à jour
        result = await updateEvaluation(existingEvaluation.id, evaluationData, token);
      } else {
        // Création
        result = await createEvaluation(evaluationData, token);
      }

      // Reset form
      setSelectedTemplateId('');
      setRating(0);
      setComments('');

      if (onSave) {
        onSave(result);
      }
    } catch (err) {
      console.error('Erreur sauvegarde:', err);
      setError(err.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  const renderStarInput = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= (hoveredRating || rating);
      stars.push(
        <button
          key={i}
          type="button"
          className={`star-btn ${isFilled ? 'filled' : 'empty'}`}
          onClick={() => setRating(i)}
          onMouseEnter={() => setHoveredRating(i)}
          onMouseLeave={() => setHoveredRating(0)}
          title={`${i} étoile${i > 1 ? 's' : ''}`}
        >
          ★
        </button>
      );
    }
    return <div className="stars-input">{stars}</div>;
  };

  // Grouper templates par catégorie
  const groupedTemplates = templates.reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push(template);
    return acc;
  }, {});

  const selectedTemplate = templates.find(t => t.id === parseInt(selectedTemplateId));

  return (
    <div className="evaluation-form-container">
      <form onSubmit={handleSubmit} className="evaluation-form">
        <h3>
          {existingEvaluation ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
              Modifier l'évaluation
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
              Nouvelle évaluation
            </>
          )}
        </h3>

        {error && <div className="form-error">{error}</div>}

        {/* Sélection de la compétence */}
        <div className="form-group">
          <label htmlFor="template-select">
            Compétence à évaluer *
            <span className="semester-info">Semestre: {semester}</span>
          </label>
          <select
            id="template-select"
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            required
            disabled={!!existingEvaluation || loading}
          >
            <option value="">-- Sélectionner une compétence --</option>
            {Object.entries(groupedTemplates).map(([category, categoryTemplates]) => (
              <optgroup key={category} label={category}>
                {categoryTemplates
                  .sort((a, b) => a.display_order - b.display_order)
                  .map(template => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Description de la compétence sélectionnée */}
        {selectedTemplate && (
          <div className="competence-description-box">
            <strong>{selectedTemplate.name}</strong>
            <p>{selectedTemplate.description}</p>
          </div>
        )}

        {/* Notation avec étoiles */}
        <div className="form-group">
          <label>
            Note *
            {rating > 0 && (
              <span className="rating-value"> ({rating}/5)</span>
            )}
          </label>
          {renderStarInput()}
          <div className="rating-legend">
            <span>1 = Insuffisant</span>
            <span>2 = Passable</span>
            <span>3 = Bien</span>
            <span>4 = Très bien</span>
            <span>5 = Excellent</span>
          </div>
        </div>

        {/* Commentaires */}
        <div className="form-group">
          <label htmlFor="comments">
            Commentaires (optionnel)
          </label>
          <textarea
            id="comments"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            rows="4"
            placeholder="Ajoutez des remarques, conseils ou félicitations..."
            disabled={loading}
          />
        </div>

        {/* Actions */}
        <div className="form-actions">
          {onCancel && (
            <button 
              type="button" 
              className="btn-cancel"
              onClick={onCancel}
              disabled={loading}
            >
              Annuler
            </button>
          )}
          <button 
            type="submit" 
            className="btn-submit"
            disabled={loading || !selectedTemplateId || rating === 0}
          >
            {loading ? 'Enregistrement...' : existingEvaluation ? 'Mettre à jour' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EvaluationForm;
