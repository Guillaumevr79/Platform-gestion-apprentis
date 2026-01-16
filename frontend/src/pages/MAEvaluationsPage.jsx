import React, { useState, useEffect } from 'react'
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { EvaluationPanel } from '../components/EvaluationPanel'
import { userAPI } from '../api/users'
import { evaluationsAPI } from '../api/evaluations'
import './MAEvaluationsPage.css'

export const MAEvaluationsPage = () => {
  const { user } = useContext(AuthContext)
  const [apprentices, setApprentices] = useState([])
  const [selectedApprentiId, setSelectedApprentiId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchApprentices()
  }, [])

  const fetchApprentices = async () => {
    try {
      setLoading(true)
      // Get apprentices supervised by this MA
      // This assumes an endpoint exists or we need to filter from a general endpoint
      const response = await userAPI.getRelations('MAITRE_APPRENTISSAGE')
      const apprenticesList = response.data.filter(r => r.role === 'APPRENTI')
      setApprentices(apprenticesList)
      
      if (apprenticesList.length > 0) {
        setSelectedApprentiId(apprenticesList[0].id)
      }
    } catch (error) {
      console.error('Failed to fetch apprentices:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredApprentices = apprentices.filter(a =>
    a.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (a.email && a.email.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div className="ma-evaluations-page">
      <h1>Évaluation des apprentis</h1>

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
            ) : filteredApprentices.length === 0 ? (
              <div className="empty">Aucun apprenti trouvé</div>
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
        </div>

        <div className="evaluation-panel-container">
          {selectedApprentiId ? (
            <EvaluationPanel 
              apprentiId={selectedApprentiId} 
              maId={user.id}
            />
          ) : (
            <div className="no-selection">
              Sélectionnez un apprenti pour commencer l'évaluation
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default MAEvaluationsPage
