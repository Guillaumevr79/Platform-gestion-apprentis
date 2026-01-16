import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { EvaluationPanel } from '../components/EvaluationPanel'
import { getResponsableApprentis } from '../api/relations'
import './TuteurEvaluationsPage.css'

export const TuteurEvaluationsPage = () => {
  const { user, token } = useAuth()
  const [apprentices, setApprentices] = useState([])
  const [selectedApprenti, setSelectedApprenti] = useState(null)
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
      if (!user || !token) return
      const list = await getResponsableApprentis(token, user.id)
      setApprentices(list || [])
      if (list && list.length > 0 && !selectedApprenti) {
        setSelectedApprenti(list[0])
      }
    } catch (error) {
      console.error('Failed to fetch apprentices:', error)
      setApprentices([])
    } finally {
      setLoading(false)
    }
  }

  const filteredApprentices = apprentices.filter(a => {
    const fullName = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase()
    const email = (a.email || '').toLowerCase()
    const query = searchTerm.toLowerCase()
    return fullName.includes(query) || email.includes(query)
  })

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
              <div className="empty">Aucun apprenti assigné</div>
            ) : (
              filteredApprentices.map(apprenti => (
                <div
                  key={apprenti.id}
                  className={`apprentice-item ${selectedApprenti?.id === apprenti.id ? 'active' : ''}`}
                  onClick={() => setSelectedApprenti(apprenti)}
                >
                  <div className="apprentice-name">{apprenti.first_name} {apprenti.last_name}</div>
                  <div className="apprentice-email">{apprenti.email}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="evaluation-panel-container">
          {selectedApprenti && user ? (
            <EvaluationPanel 
              apprentiId={selectedApprenti.id} 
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
