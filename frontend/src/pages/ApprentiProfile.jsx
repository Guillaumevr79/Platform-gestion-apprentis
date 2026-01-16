import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { getUser } from "../api/users.js";
import { getApprentiResponsables } from "../api/relations.js";
import { getApprentiDeliverables, submitDeliverable } from "../api/deliverables.js";
import { getApprentiJournals, submitJournal } from "../api/journals.js";
import { Clock, Calendar, Lock } from 'react-feather';

export function ApprentiProfile() {
  const { id } = useParams();
  const { token, user: currentUser } = useAuth();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [responsables, setResponsables] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [journals, setJournals] = useState([]);
  const [activeTab, setActiveTab] = useState("info");
  const [submitting, setSubmitting] = useState(null); // Pour tracker quel doc est en cours de soumission
  const [submitError, setSubmitError] = useState(null);
  const navigate = useNavigate();

  const isCoordinatrice = currentUser?.role === "coordinatrice";

  useEffect(() => {
    if (!id) return;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getUser(token, id);
        setUser(data);
        // load responsables
        try {
          const resp = await getApprentiResponsables(token, id);
          setResponsables(resp || []);
        } catch (err) {
          console.warn("could not load responsables", err);
        }
        // load deliverables
        try {
          const deliv = await getApprentiDeliverables(id, token);
          setDeliverables(deliv || []);
        } catch (err) {
          console.warn("could not load deliverables", err);
        }
        // load journals
        try {
          const jour = await getApprentiJournals(id, token);
          setJournals(jour || []);
        } catch (err) {
          console.warn("could not load journals", err);
        }
      } catch (err) {
        console.error(err);
        setError(err.message || "Erreur lors du chargement");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, token]);

  // Fonction pour soumettre un journal
  const handleSubmitJournal = async (journalId) => {
    setSubmitting(`journal-${journalId}`);
    setSubmitError(null);
    try {
      const updated = await submitJournal(journalId, token);
      // Mettre à jour la liste des journaux
      setJournals(journals.map(j => j.id === journalId ? updated : j));
    } catch (err) {
      setSubmitError(err.message || "Erreur lors de la soumission du journal");
      console.error(err);
    } finally {
      setSubmitting(null);
    }
  };

  // Fonction pour soumettre un livrable
  const handleSubmitDeliverable = async (deliverableId) => {
    setSubmitting(`deliverable-${deliverableId}`);
    setSubmitError(null);
    try {
      const updated = await submitDeliverable(deliverableId, token);
      // Mettre à jour la liste des livrables
      setDeliverables(deliverables.map(d => d.id === deliverableId ? updated : d));
    } catch (err) {
      setSubmitError(err.message || "Erreur lors de la soumission du livrable");
      console.error(err);
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) return <p>Chargement…</p>;
  if (error) return <p className="error">{error}</p>;
  if (!user) return <p>Utilisateur introuvable.</p>;

  return (
    <section className="card" style={{ maxWidth: 1000, margin: '1.5rem auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>Fiche apprenti - {user.first_name} {user.last_name}</h2>
        <button className="ghost" onClick={() => navigate(-1)}>Retour</button>
      </div>

      {/* Onglets */}
      <div style={{ 
        display: 'flex', 
        gap: 8, 
        borderBottom: '2px solid #e2e8f0', 
        marginBottom: 20 
      }}>
        <button 
          onClick={() => setActiveTab("info")}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            borderBottom: activeTab === "info" ? '3px solid #667eea' : '3px solid transparent',
            fontWeight: activeTab === "info" ? 'bold' : 'normal',
            color: activeTab === "info" ? '#667eea' : '#64748b'
          }}
        >
          Informations
        </button>
        <button 
          onClick={() => setActiveTab("livrables")}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            borderBottom: activeTab === "livrables" ? '3px solid #667eea' : '3px solid transparent',
            fontWeight: activeTab === "livrables" ? 'bold' : 'normal',
            color: activeTab === "livrables" ? '#667eea' : '#64748b'
          }}
        >
          Livrables ({deliverables.length})
        </button>
        <button 
          onClick={() => setActiveTab("journaux")}
          style={{
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            borderBottom: activeTab === "journaux" ? '3px solid #667eea' : '3px solid transparent',
            fontWeight: activeTab === "journaux" ? 'bold' : 'normal',
            color: activeTab === "journaux" ? '#667eea' : '#64748b'
          }}
        >
          Journaux ({journals.length})
        </button>
        {isCoordinatrice && (
          <button 
            onClick={() => setActiveTab("documents")}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              borderBottom: activeTab === "documents" ? '3px solid #667eea' : '3px solid transparent',
              fontWeight: activeTab === "documents" ? 'bold' : 'normal',
              color: activeTab === "documents" ? '#667eea' : '#64748b'
            }}
          >
            Documents partagés
          </button>
        )}
      </div>

      {/* Contenu des onglets */}
      {activeTab === "info" && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div>
              <p><strong>Prénom</strong><br />{user.first_name || '-'}</p>
              <p><strong>Nom</strong><br />{user.last_name || '-'}</p>
              <p><strong>Email</strong><br />{user.email}</p>
            </div>
            <div>
              <p><strong>Rôle</strong><br />{user.role}</p>
              <p><strong>Statut</strong><br />{user.is_temp_password ? 'Mot de passe temporaire' : 'Actif'}</p>
            </div>
          </div>
          <div>
            <h3>Responsables</h3>
            {responsables.length === 0 ? (
              <p>Aucun responsable assigné.</p>
            ) : (
              <ul>
                {responsables.map((r) => (
                  <li key={r.id}>{r.first_name} {r.last_name} — {r.role} — {r.email}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === "livrables" && (
        <div>
          <h3>Livrables de l'apprenti</h3>
          {submitError && <p style={{ color: '#dc2626', marginBottom: 12 }}>❌ {submitError}</p>}
          {deliverables.length === 0 ? (
            <p style={{ color: '#64748b', fontStyle: 'italic' }}>Aucun livrable pour le moment.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {deliverables.map((d) => (
                <div key={d.id} style={{ 
                  padding: 16, 
                  border: '1px solid #e2e8f0', 
                  borderRadius: 8,
                  backgroundColor: d.status === 'draft' ? '#fef3c7' : d.status === 'submitted' ? '#dbeafe' : '#f0fdf4',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                        <strong style={{ fontSize: '1.1rem' }}>{d.title}</strong>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          padding: '4px 10px', 
                          borderRadius: 12,
                          backgroundColor: d.status === 'draft' ? '#fbbf24' : d.status === 'submitted' ? '#3b82f6' : '#22c55e',
                          color: 'white',
                          fontWeight: 'bold'
                        }}>
                          {d.status}
                        </span>
                      </div>
                      {d.template_title && (
                        <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: 8 }}>
                          📋 Template: {d.template_title}
                        </div>
                      )}
                      {d.deadline && (
                        <div style={{ fontSize: '0.85rem', color: '#dc2626', marginBottom: 8 }}>
                          <Clock size={14} />
                        </div>
                      )}
                      {d.description && (
                        <p style={{ fontSize: '0.9rem', marginTop: 8, color: '#475569' }}>
                          {d.description}
                        </p>
                      )}
                      {d.file_name && (
                        <div style={{ marginTop: 12, fontSize: '0.9rem', padding: 8, backgroundColor: 'white', borderRadius: 4 }}>
                          📎 <strong>Fichier:</strong> {d.file_name}
                        </div>
                      )}
                      {d.status === 'draft' && (
                        <button
                          onClick={() => handleSubmitDeliverable(d.id)}
                          disabled={submitting === `deliverable-${d.id}`}
                          style={{
                            marginTop: 12,
                            padding: '8px 16px',
                            backgroundColor: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: 4,
                            cursor: submitting === `deliverable-${d.id}` ? 'not-allowed' : 'pointer',
                            opacity: submitting === `deliverable-${d.id}` ? 0.6 : 1,
                            fontWeight: 'bold'
                          }}
                        >
                          {submitting === `deliverable-${d.id}` ? '⏳ Soumission...' : '📤 Soumettre'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "journaux" && (
        <div>
          <h3>Journaux de formation</h3>
          {submitError && <p style={{ color: '#dc2626', marginBottom: 12 }}>❌ {submitError}</p>}
          {journals.length === 0 ? (
            <p style={{ color: '#64748b', fontStyle: 'italic' }}>Aucun journal pour le moment.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {journals.map((j) => (
                <div key={j.id} style={{ 
                  padding: 16, 
                  border: '1px solid #e2e8f0', 
                  borderRadius: 8,
                  backgroundColor: j.status === 'draft' ? '#fef3c7' : j.status === 'submitted' ? '#dbeafe' : '#f0fdf4',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                        <strong style={{ fontSize: '1.1rem' }}>{j.template_title || 'Journal de formation'}</strong>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          padding: '4px 10px', 
                          borderRadius: 12,
                          backgroundColor: j.status === 'draft' ? '#fbbf24' : j.status === 'submitted' ? '#3b82f6' : '#22c55e',
                          color: 'white',
                          fontWeight: 'bold'
                        }}>
                          {j.status}
                        </span>
                      </div>
                      {j.deadline && (
                        <div style={{ fontSize: '0.85rem', color: '#dc2626', marginBottom: 8 }}>
                          <Clock size={14} />
                        </div>
                      )}
                      {j.template_description && (
                        <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: 12 }}>
                          {j.template_description}
                        </p>
                      )}
                      {j.periodes && j.periodes.length > 0 && (
                        <div style={{ marginTop: 12 }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: 8 }}>
                            <Calendar size={14} />
                          </div>
                          {j.periodes.map((p, idx) => (
                            <div key={p.id} style={{ 
                              padding: 10, 
                              backgroundColor: 'white', 
                              borderRadius: 4, 
                              marginBottom: 8,
                              borderLeft: '3px solid #667eea'
                            }}>
                              <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: 4 }}>
                                <strong>Période {idx + 1}:</strong> {new Date(p.date_debut).toLocaleDateString('fr-FR')} → {new Date(p.date_fin).toLocaleDateString('fr-FR')}
                              </div>
                              <div style={{ fontSize: '0.9rem', color: '#475569' }}>
                                {p.description_missions}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {j.status === 'draft' && (
                        <button
                          onClick={() => handleSubmitJournal(j.id)}
                          disabled={submitting === `journal-${j.id}`}
                          style={{
                            marginTop: 12,
                            padding: '8px 16px',
                            backgroundColor: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: 4,
                            cursor: submitting === `journal-${j.id}` ? 'not-allowed' : 'pointer',
                            opacity: submitting === `journal-${j.id}` ? 0.6 : 1,
                            fontWeight: 'bold'
                          }}
                        >
                          {submitting === `journal-${j.id}` ? '⏳ Soumission...' : '📤 Soumettre'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "documents" && isCoordinatrice && (
        <div>
          <h3>Documents partagés</h3>
          <p style={{ color: '#64748b', fontStyle: 'italic' }}>
            Section réservée à la coordinatrice pour consulter les documents personnels de l'apprenti (CV, contrat d'apprentissage, etc.)
          </p>
          <div style={{ marginTop: 16, padding: 16, backgroundColor: '#f8fafc', borderRadius: 8, border: '1px dashed #cbd5e1' }}>
            <p style={{ textAlign: 'center', color: '#64748b' }}>
              <Lock size={16} />
            </p>
          </div>
        </div>
      )}

    </section>
  );
}
