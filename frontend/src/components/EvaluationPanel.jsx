import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { createEvaluation, updateEvaluation, deleteEvaluation, getApprentiEvaluations, getDeliverableEvaluations, getJournalEvaluations } from '../api/evaluations'
import { getApprentiDeliverables } from '../api/deliverables'
import { getApprentiJournals } from '../api/journals'
import './EvaluationPanel.css'

export const EvaluationPanel = ({ apprentiId, maId }) => {
  const { token } = useAuth()
  const [deliverables, setDeliverables] = useState([])
  const [journals, setJournals] = useState([])
  const [evaluations, setEvaluations] = useState([])
  const [selectedTab, setSelectedTab] = useState('deliverables')
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    score: 10,
    comment: ''
  })

  useEffect(() => {
    if (token && apprentiId) {
      fetchData()
    }
  }, [token, apprentiId])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      // Fetch deliverables
      const delivResponse = await getApprentiDeliverables(apprentiId, token)
      setDeliverables(delivResponse || [])
      
      // Fetch journals
      const journalResponse = await getApprentiJournals(apprentiId, token)
      setJournals(journalResponse || [])
      
      // Fetch evaluations
      const evalResponse = await getApprentiEvaluations(apprentiId, token)
      setEvaluations(evalResponse || [])
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEvaluateDeliverable = (deliverable) => {
    const existing = evaluations.find(e => e.deliverable_id === deliverable.id)
    if (existing) {
      setEditingId(existing.id)
      setFormData({
        score: existing.score,
        comment: existing.comment || ''
      })
    } else {
      setEditingId(`new-deliverable-${deliverable.id}`)
      setFormData({
        score: 10,
        comment: ''
      })
    }
  }

  const handleEvaluateJournal = (journal) => {
    const existing = evaluations.find(e => e.journal_id === journal.id)
    if (existing) {
      setEditingId(existing.id)
      setFormData({
        score: existing.score,
        comment: existing.comment || ''
      })
    } else {
      setEditingId(`new-journal-${journal.id}`)
      setFormData({
        score: 10,
        comment: ''
      })
    }
  }

  const handleSaveEvaluation = async () => {
    try {
      if (editingId.toString().startsWith('new-')) {
        // Create new evaluation
        const [type, id] = editingId.split('-').slice(1)
        const payload = {
          ma_id: maId,
          apprenti_id: apprentiId,
          score: formData.score,
          comment: formData.comment
        }
        
        if (type === 'deliverable') {
          payload.deliverable_id = parseInt(id)
        } else if (type === 'journal') {
          payload.journal_id = parseInt(id)
        }
        
        const response = await createEvaluation(payload, token)
        setEvaluations([...evaluations, response])
      } else {
        // Update existing evaluation
        const response = await updateEvaluation(editingId, {
          score: formData.score,
          comment: formData.comment
        }, token)
        setEvaluations(evaluations.map(e => 
          e.id === editingId ? response : e
        ))
      }
      
      setEditingId(null)
      setFormData({ score: 10, comment: '' })
    } catch (error) {
      console.error('Failed to save evaluation:', error)
    }
  }

  const handleDeleteEvaluation = async (evaluationId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette évaluation ?')) {
      try {
        await deleteEvaluation(evaluationId, token)
        setEvaluations(evaluations.filter(e => e.id !== evaluationId))
        setEditingId(null)
      } catch (error) {
        console.error('Failed to delete evaluation:', error)
      }
    }
  }

  const getEvaluationForItem = (itemId, type) => {
    return evaluations.find(e => 
      (type === 'deliverable' && e.deliverable_id === itemId) ||
      (type === 'journal' && e.journal_id === itemId)
    )
  }

  if (loading) return <div className="evaluation-panel loading">Chargement...</div>

  return (
    <div className="evaluation-panel">
      <h2>Évaluation de l'apprenti</h2>
      
      <div className="evaluation-tabs">
        <button
          className={`tab ${selectedTab === 'deliverables' ? 'active' : ''}`}
          onClick={() => setSelectedTab('deliverables')}
        >
          Livrables ({deliverables.length})
        </button>
        <button
          className={`tab ${selectedTab === 'journals' ? 'active' : ''}`}
          onClick={() => setSelectedTab('journals')}
        >
          Journaux ({journals.length})
        </button>
      </div>

      <div className="evaluation-content">
        {selectedTab === 'deliverables' && (
          <div className="evaluation-list">
            {deliverables.length === 0 ? (
              <p className="empty">Aucun livrable</p>
            ) : (
              deliverables.map(deliverable => {
                const evaluation = getEvaluationForItem(deliverable.id, 'deliverable')
                
                return (
                  <div key={deliverable.id} className="evaluation-item">
                    <div className="item-info">
                      <h4>{deliverable.title}</h4>
                      <p>{deliverable.description}</p>
                      {evaluation && (
                        <div className="evaluation-badge">
                          Score: {evaluation.score}/20
                        </div>
                      )}
                    </div>
                    <button
                      className="evaluate-btn"
                      onClick={() => handleEvaluateDeliverable(deliverable)}
                    >
                      {evaluation ? 'Modifier' : 'Évaluer'}
                    </button>
                  </div>
                )
              })
            )}
          </div>
        )}

        {selectedTab === 'journals' && (
          <div className="evaluation-list">
            {journals.length === 0 ? (
              <p className="empty">Aucun journal</p>
            ) : (
              journals.map(journal => {
                const evaluation = getEvaluationForItem(journal.id, 'journal')
                
                return (
                  <div key={journal.id} className="evaluation-item">
                    <div className="item-info">
                      <h4>{journal.name || 'Journal'}</h4>
                      {journal.reflection && (
                        <p>{journal.reflection.substring(0, 100)}...</p>
                      )}
                      {evaluation && (
                        <div className="evaluation-badge">
                          Score: {evaluation.score}/20
                        </div>
                      )}
                    </div>
                    <button
                      className="evaluate-btn"
                      onClick={() => handleEvaluateJournal(journal)}
                    >
                      {evaluation ? 'Modifier' : 'Évaluer'}
                    </button>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      {editingId && (
        <div className="evaluation-modal-overlay" onClick={() => setEditingId(null)}>
          <div className="evaluation-modal" onClick={e => e.stopPropagation()}>
            <h3>Évaluation</h3>
            
            <div className="form-group">
              <label>Score (0-20)</label>
              <input
                type="range"
                min="0"
                max="20"
                value={formData.score}
                onChange={e => setFormData({ ...formData, score: parseInt(e.target.value) })}
              />
              <div className="score-display">{formData.score}/20</div>
            </div>

            <div className="form-group">
              <label>Commentaire</label>
              <textarea
                value={formData.comment}
                onChange={e => setFormData({ ...formData, comment: e.target.value })}
                placeholder="Entrez votre commentaire..."
                rows="5"
              />
            </div>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setEditingId(null)}>
                Annuler
              </button>
              {!editingId.toString().startsWith('new-') && (
                <button 
                  className="btn-delete" 
                  onClick={() => handleDeleteEvaluation(editingId)}
                >
                  Supprimer
                </button>
              )}
              <button className="btn-save" onClick={handleSaveEvaluation}>
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
