import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { apiFetch } from "../api/client";
import { Calendar } from 'react-feather';
import "../styles/journals.css";

export function JournalEditPage() {
  const { journalId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [journal, setJournal] = useState(null);
  const [periodes, setPeriodes] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token && journalId) {
      fetchJournal();
    }
  }, [token, journalId]);

  const fetchJournal = async () => {
    try {
      setLoading(true);
      const data = await apiFetch(`/journals/${journalId}`, { token });
      setJournal(data);
      setPeriodes(data.periodes && data.periodes.length > 0 ? data.periodes : [createEmptyPeriode()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createEmptyPeriode = () => ({
    date_debut: "",
    date_fin: "",
    description_missions: ""
  });

  const handleAddPeriode = () => {
    setPeriodes([...periodes, createEmptyPeriode()]);
  };

  const handleRemovePeriode = (index) => {
    if (periodes.length > 1) {
      setPeriodes(periodes.filter((_, i) => i !== index));
    }
  };

  const handlePeriodeChange = (index, field, value) => {
    const newPeriodes = [...periodes];
    newPeriodes[index] = { ...newPeriodes[index], [field]: value };
    setPeriodes(newPeriodes);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    for (let i = 0; i < periodes.length; i++) {
      const p = periodes[i];
      if (!p.date_debut || !p.date_fin || !p.description_missions) {
        alert(`Veuillez remplir tous les champs de la période ${i + 1}`);
        return;
      }
      if (new Date(p.date_debut) > new Date(p.date_fin)) {
        alert(`La date de début doit être avant la date de fin pour la période ${i + 1}`);
        return;
      }
    }

    try {
      setSubmitting(true);
      await apiFetch(`/journals/${journalId}`, {
        method: "PUT",
        body: JSON.stringify({
          periodes: periodes.map(p => ({
            date_debut: new Date(p.date_debut).toISOString(),
            date_fin: new Date(p.date_fin).toISOString(),
            description_missions: p.description_missions
          }))
        }),
        token
      });
      alert("Journal mis à jour avec succès !");
      navigate("/learner/journals");
    } catch (err) {
      alert("Erreur lors de la mise à jour : " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="journals-page"><div className="loading">Chargement...</div></div>;
  }

  if (error) {
    return <div className="journals-page"><div className="error-message">Erreur : {error}</div></div>;
  }

  if (!journal) {
    return <div className="journals-page"><div className="error-message">Journal introuvable</div></div>;
  }

  return (
    <div className="journals-page">
      <div className="page-header">
        <h1>Éditer mon journal</h1>
        <p>{journal.template_title}</p>
        {journal.deadline && (
          <p className="deadline-notice">
            <Calendar size={16} />
          </p>
        )}
      </div>

      {journal.template_description && (
        <div className="info-message" style={{ marginBottom: '2rem' }}>
          <strong>Consignes :</strong>
          <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>{journal.template_description}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="periodes-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Périodes de travail</h2>
            <button type="button" className="btn ghost" onClick={handleAddPeriode}>
              + Ajouter une période
            </button>
          </div>

          {periodes.map((periode, index) => (
            <div key={index} className="periode-card" style={{ marginBottom: '1.5rem', padding: '1.5rem', border: '1px solid #ddd', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3>Période {index + 1}</h3>
                {periodes.length > 1 && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => handleRemovePeriode(index)}
                    style={{ color: '#e74c3c' }}
                  >
                    Supprimer
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label>Date de début *</label>
                  <input
                    type="date"
                    value={periode.date_debut ? new Date(periode.date_debut).toISOString().split('T')[0] : ''}
                    onChange={(e) => handlePeriodeChange(index, 'date_debut', e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.25rem' }}
                  />
                </div>
                <div>
                  <label>Date de fin *</label>
                  <input
                    type="date"
                    value={periode.date_fin ? new Date(periode.date_fin).toISOString().split('T')[0] : ''}
                    onChange={(e) => handlePeriodeChange(index, 'date_fin', e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.5rem', marginTop: '0.25rem' }}
                  />
                </div>
              </div>

              <div>
                <label>Description des missions *</label>
                <textarea
                  value={periode.description_missions}
                  onChange={(e) => handlePeriodeChange(index, 'description_missions', e.target.value)}
                  placeholder="Décrivez les tâches et missions réalisées pendant cette période..."
                  required
                  rows="6"
                  style={{ width: '100%', padding: '0.75rem', marginTop: '0.25rem', fontFamily: 'inherit' }}
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Enregistrement..." : "Enregistrer"}
          </button>
          <button type="button" className="btn ghost" onClick={() => navigate("/learner/journals")}>
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
}
