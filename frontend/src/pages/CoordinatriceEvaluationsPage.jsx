import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getAllEvaluations } from '../api/evaluations'
import { listPromotions } from '../api/admin'
import './CoordinatriceEvaluationsPage.css'

export const CoordinatriceEvaluationsPage = () => {
  const { token } = useAuth()
  const [evaluations, setEvaluations] = useState([])
  const [filteredEvaluations, setFilteredEvaluations] = useState([])
  const [promotions, setPromotions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Filtres
  const [searchApprenti, setSearchApprenti] = useState('')
  const [selectedPromotion, setSelectedPromotion] = useState('')
  const [minScore, setMinScore] = useState('')
  const [maxScore, setMaxScore] = useState('')
  const [sortBy, setSortBy] = useState('recent')

  useEffect(() => {
    if (token) {
      fetchEvaluations()
      fetchPromotions()
    }
  }, [token])

  const fetchPromotions = async () => {
    try {
      const data = await listPromotions()
      setPromotions(data || [])
    } catch (err) {
      console.error('Erreur lors du chargement des promotions:', err)
    }
  }

  const fetchEvaluations = async () => {
    try {
      setLoading(true)
      const data = await getAllEvaluations(token, 0, 500)
      setEvaluations(data || [])
      setFilteredEvaluations(data || [])
    } catch (err) {
      console.error('Erreur lors du chargement des évaluations:', err)
      setError('Impossible de charger les évaluations')
    } finally {
      setLoading(false)
    }
  }

  // Appliquer les filtres
  useEffect(() => {
    let filtered = [...evaluations]

    // Filtre par apprenti (recherche par nom/email)
    if (searchApprenti.trim()) {
      filtered = filtered.filter(e => {
        const apprentiName = e.apprenti?.first_name + ' ' + e.apprenti?.last_name || ''
        const apprentiEmail = e.apprenti?.email || ''
        const query = searchApprenti.toLowerCase()
        return apprentiName.toLowerCase().includes(query) || apprentiEmail.toLowerCase().includes(query)
      })
    }

    // Filtre par promotion
    if (selectedPromotion) {
      filtered = filtered.filter(e => e.apprenti?.promotion_id === parseInt(selectedPromotion))
    }

    // Filtre par score minimum
    if (minScore !== '') {
      filtered = filtered.filter(e => e.score >= parseInt(minScore))
    }

    // Filtre par score maximum
    if (maxScore !== '') {
      filtered = filtered.filter(e => e.score <= parseInt(maxScore))
    }

    // Tri
    if (sortBy === 'recent') {
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    } else if (sortBy === 'score_high') {
      filtered.sort((a, b) => b.score - a.score)
    } else if (sortBy === 'score_low') {
      filtered.sort((a, b) => a.score - b.score)
    }

    setFilteredEvaluations(filtered)
  }, [searchApprenti, selectedPromotion, minScore, maxScore, sortBy, evaluations])

  // Statistiques
  const stats = {
    total: evaluations.length,
    moyenne: evaluations.length > 0 ? (evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length).toFixed(2) : 0,
    maxScore: evaluations.length > 0 ? Math.max(...evaluations.map(e => e.score)) : 0,
    minScore: evaluations.length > 0 ? Math.min(...evaluations.map(e => e.score)) : 0,
  }

  if (loading) {
    return (
      <div className="coordinatrice-evaluations-page">
        <div className="loading">Chargement des évaluations...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="coordinatrice-evaluations-page">
        <div className="error-message">{error}</div>
      </div>
    )
  }

  return (
    <div className="coordinatrice-evaluations-page">
      <h1>Évaluations des Apprentis</h1>
      <p className="subtitle">Résultats des évaluations par les tuteurs pédagogiques</p>

      {/* Statistiques */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total</h3>
          <p className="stat-value">{stats.total}</p>
        </div>
        <div className="stat-card">
          <h3>Moyenne</h3>
          <p className="stat-value">{stats.moyenne}/20</p>
        </div>
        <div className="stat-card">
          <h3>Meilleur score</h3>
          <p className="stat-value">{stats.maxScore}/20</p>
        </div>
        <div className="stat-card">
          <h3>Score le plus bas</h3>
          <p className="stat-value">{stats.minScore}/20</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Rechercher apprenti</label>
          <input
            type="text"
            placeholder="Nom ou email..."
            value={searchApprenti}
            onChange={e => setSearchApprenti(e.target.value)}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>Promotion</label>
          <select 
            value={selectedPromotion} 
            onChange={e => setSelectedPromotion(e.target.value)} 
            className="filter-select"
          >
            <option value="">Toutes les promotions</option>
            {promotions.map(promo => (
              <option key={promo.id} value={promo.id}>
                {promo.name} ({promo.year})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Score minimum</label>
          <input
            type="number"
            min="0"
            max="20"
            placeholder="Min"
            value={minScore}
            onChange={e => setMinScore(e.target.value)}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>Score maximum</label>
          <input
            type="number"
            min="0"
            max="20"
            placeholder="Max"
            value={maxScore}
            onChange={e => setMaxScore(e.target.value)}
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>Trier par</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="filter-select">
            <option value="recent">Plus récent</option>
            <option value="score_high">Score décroissant</option>
            <option value="score_low">Score croissant</option>
          </select>
        </div>

        <button 
          onClick={() => {
            setSearchApprenti('')
            setSelectedPromotion('')
            setMinScore('')
            setMaxScore('')
            setSortBy('recent')
          }}
          className="reset-filters-btn"
        >
          Réinitialiser
        </button>
      </div>

      {/* Tableau */}
      <div className="evaluations-table-container">
        {filteredEvaluations.length === 0 ? (
          <div className="no-results">
            <p>Aucune évaluation trouvée</p>
          </div>
        ) : (
          <table className="evaluations-table">
            <thead>
              <tr>
                <th>Apprenti</th>
                <th>Email</th>
                <th>Type d'évaluation</th>
                <th>Score</th>
                <th>Commentaire</th>
                <th>Évaluateur</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvaluations.map(evaluation => (
                <tr key={evaluation.id} className={`score-${evaluation.score >= 15 ? 'high' : evaluation.score >= 10 ? 'medium' : 'low'}`}>
                  <td className="cell-apprenti">
                    {evaluation.apprenti?.first_name} {evaluation.apprenti?.last_name}
                  </td>
                  <td className="cell-email">{evaluation.apprenti?.email}</td>
                  <td className="cell-type">
                    {evaluation.deliverable_id ? '📄 Livrable' : '📔 Journal'}
                  </td>
                  <td className="cell-score">
                    <span className="score-badge">{evaluation.score}/20</span>
                  </td>
                  <td className="cell-comment" title={evaluation.comment}>
                    {evaluation.comment ? evaluation.comment.substring(0, 50) + '...' : '—'}
                  </td>
                  <td className="cell-evaluator">
                    {evaluation.ma?.first_name} {evaluation.ma?.last_name}
                  </td>
                  <td className="cell-date">
                    {new Date(evaluation.created_at).toLocaleDateString('fr-FR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="results-info">
        Affichage de {filteredEvaluations.length} évaluation(s) sur {evaluations.length}
      </div>
    </div>
  )
}

export default CoordinatriceEvaluationsPage
