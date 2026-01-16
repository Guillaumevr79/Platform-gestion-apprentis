import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { EvaluationPanel } from '../components/EvaluationPanel'
import { getApprentiJournals } from '../api/journals'
import './TuteurEvaluationsPage.css'

export const TuteurEvaluationsPage = () => {
  const { user, token } = useAuth()
  const [apprentices, setApprentices] = useState([])
  const [selectedApprentiId, setSelectedApprentiId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (token) {
      fetchApprentices()
    }
  }, [token])

  const fetchApprentices = async () => {
    try {
      setLoading(true)
      // Get apprentices - get their journals to find unique apprentices
      // This is a workaround to get the list of apprentices
      const journals = await getApprentiJournals(1, token)
      // For now, we'll use a simplified approach
      // In a real app, you'd have a proper endpoint to list apprentices for a tuteur
      setApprentices([])
    } catch (error) {
      console.error('Failed to fetch apprentices:', error)
      // Set empty list if there's an error
      setApprentices([])
    } finally {
      setLoading(false)
    }
  }

  const filteredApprentices = apprentices.filter(a =>
    (a.full_name && a.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (a.email && a.email.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div className="tuteur-evaluations-page">
      <h1>Évaluation des apprentis (Tuteur Pédagogique)</h1>

      <div className="evaluations-container">
        <div className="apprentices-list-sidebar">
          <div className="search-box">
            <input
              type="text"
              placeholder="Rechercher un apprenti..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="apprentices-list">
            {loading ? (
              <div className="loading">Chargement...</div>
            ) : apprentices.length === 0 ? (
              <div className="empty">Aucun apprenti trouvé. Entrez un ID d'apprenti manuellement ou utilisez la zone ci-dessous.</div>
            ) : (
              filteredApprentices.map(apprenti => (
                <div
                  key={apprenti.id}
                  className={`apprentice-item ${selectedApprentiId === apprenti.id ? 'active' : ''}`}
                  onClick={() => setSelectedApprentiId(apprenti.id)}
                >
                  <div className="apprentice-name">{apprenti.full_name}</div>
                  <div className="apprentice-email">{apprenti.email}</div>
                </div>
              ))
            )}
          </div>

          <div className="manual-input">
            <input
              type="number"
              placeholder="Ou entrez l'ID de l'apprenti"
              onChange={e => {
                const id = parseInt(e.target.value)
                if (id > 0) setSelectedApprentiId(id)
              }}
            />
          </div>
        </div>

        <div className="evaluation-panel-container">
          {selectedApprentiId && user ? (
            <EvaluationPanel 
              apprentiId={selectedApprentiId} 
              maId={user.id}
            />
          ) : (
            <div className="no-selection">
              Sélectionnez un apprenti ou entrez son ID pour commencer l'évaluation
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default TuteurEvaluationsPage
