import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiFetch } from "../api/client";
import { Folder, FileText } from 'react-feather';
import "../styles/depositZones.css";

export function MyDepositZonesPage() {
  const { user, token } = useAuth();
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [showDepositForm, setShowDepositForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    file: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  useEffect(() => {
    if (token) {
      fetchZones();
    }
  }, [token]);

  const fetchZones = async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/deposit-zones/my-zones", { token });
      // Filtrer pour ne garder que les zones de type "journal" ou "both"
      const filteredZones = (data || []).filter(zone => 
        zone.deposit_type === 'journal' || zone.deposit_type === 'both'
      );
      setZones(filteredZones);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getDepositTypeLabel = (type) => {
    const labels = {
      journal: "Journal de formation",
      deliverable: "Livrable",
      both: "Journal et Livrable",
    };
    return labels[type] || type;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, file }));
    }
  };

  const resetForm = () => {
    setFormData({ title: "", description: "", file: null });
    const fileInput = document.getElementById("file-input");
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (status) => {
    if (!formData.title.trim()) {
      setError("Veuillez saisir un titre");
      return;
    }

    if (!formData.file) {
      setError("Veuillez sélectionner un fichier");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Pour l'instant, on simule l'URL du fichier
      const fileUrl = `/uploads/${Date.now()}_${formData.file.name}`;

      const payload = {
        title: formData.title,
        description: formData.description,
        file_url: fileUrl,
        file_name: formData.file.name,
        file_type: formData.file.type || formData.file.name.split('.').pop(),
        status: status,
        apprenti_id: user.id,
      };

      await apiFetch("/deliverables/", {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      });

      setSuccessMessage(
        status === "draft"
          ? "Document enregistré en brouillon"
          : "Document soumis avec succès"
      );

      resetForm();
      setShowDepositForm(false);
      setSelectedZone(null);

    } catch (err) {
      setError(err.message || "Erreur lors du dépôt");
    } finally {
      setSubmitting(false);
    }
  };

  const openDepositForm = () => {
    setShowDepositForm(true);
    setError(null);
  };

  const closeModal = () => {
    setSelectedZone(null);
    setShowDepositForm(false);
    resetForm();
    setError(null);
  };

  if (loading) {
    return (
      <div className="deposit-zones-page">
        <div className="loading">Chargement des zones de dépôt...</div>
      </div>
    );
  }

  return (
    <div className="deposit-zones-page">
      <div className="page-header">
        <h1>Mes Zones de Dépôt</h1>
        <p>Consultez vos zones de dépôt et déposez vos documents</p>
      </div>

      {successMessage && (
        <div className="alert alert-success">
          {successMessage}
          <button className="alert-close" onClick={() => setSuccessMessage(null)}>×</button>
        </div>
      )}

      {zones.length === 0 ? (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="3" y1="9" x2="21" y2="9"></line>
            <line x1="9" y1="21" x2="9" y2="9"></line>
          </svg>
          <h3>Aucune zone de dépôt disponible</h3>
          <p>Votre coordinatrice n'a pas encore créé de zones de dépôt pour votre promotion</p>
        </div>
      ) : (
        <div className="zones-grid">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className={`zone-card ${!zone.is_open ? 'zone-closed' : ''}`}
              onClick={() => setSelectedZone(zone)}
              style={{ cursor: 'pointer' }}
            >
              <div className="zone-header">
                <h3>{zone.template_name || "Zone de dépôt"}</h3>
                <span className={`status-badge ${zone.is_open ? 'open' : 'closed'}`}>
                  {zone.is_open ? 'Ouverte' : 'Fermée'}
                </span>
              </div>
              <p className="zone-content">
                {zone.template_description?.substring(0, 150) || "Aucune description"}
                {zone.template_description?.length > 150 && '...'}
              </p>
              <div className="zone-footer">
                <span className="zone-type">
                  <Folder size={16} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedZone && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedZone.template_name || "Zone de dépôt"}</h2>
              <button className="close-btn" onClick={closeModal}>×</button>
            </div>

            {!showDepositForm ? (
              <>
                <div className="modal-body">
                  <div className="detail-row">
                    <strong>Type de dépôt :</strong> {getDepositTypeLabel(selectedZone.deposit_type)}
                  </div>
                  <div className="detail-row">
                    <strong>Statut :</strong>{' '}
                    <span className={`status-badge ${selectedZone.is_open ? 'open' : 'closed'}`}>
                      {selectedZone.is_open ? 'Ouverte' : 'Fermée'}
                    </span>
                  </div>
                  {selectedZone.template_description && (
                    <div className="detail-row">
                      <strong>Description :</strong>
                      <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                        {selectedZone.template_description}
                      </p>
                    </div>
                  )}
                  {!selectedZone.is_open && selectedZone.closure_message && (
                    <div className="detail-row">
                      <strong>Message de fermeture :</strong>
                      <p className="closure-message" style={{ marginTop: '0.5rem' }}>
                        {selectedZone.closure_message}
                      </p>
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  {selectedZone.is_open ? (
                    <button className="btn primary" onClick={openDepositForm}>
                      Déposer un document
                    </button>
                  ) : (
                    <button className="btn primary" disabled>
                      Déposer (fermé)
                    </button>
                  )}
                  <button className="btn ghost" onClick={closeModal}>Fermer</button>
                </div>
              </>
            ) : (
              <>
                <div className="modal-body">
                  {error && (
                    <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                      {error}
                      <button className="alert-close" onClick={() => setError(null)}>×</button>
                    </div>
                  )}

                  <form className="deposit-form" onSubmit={(e) => e.preventDefault()}>
                    <div className="form-group">
                      <label htmlFor="title">Titre du document *</label>
                      <input
                        type="text"
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        placeholder="Ex: Rapport de stage - Semaine 1"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="description">Description</label>
                      <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        placeholder="Décrivez brièvement le contenu..."
                        rows={3}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="file-input">Fichier *</label>
                      <input
                        type="file"
                        id="file-input"
                        onChange={handleFileChange}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
                        className="file-input"
                      />
                      {formData.file && (
                        <div className="file-preview">
                          <FileText size={16} />
                          {formData.file.name}
                        </div>
                      )}
                    </div>
                  </form>

                  <div className="form-help">
                    <strong>Valider</strong> : Enregistre en brouillon (visible uniquement par vous)<br />
                    <strong>Enregistrer</strong> : Soumet le document (visible par vos tuteurs)
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="btn secondary"
                    onClick={() => handleSubmit("draft")}
                    disabled={submitting}
                  >
                    {submitting ? "..." : "Valider"}
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => handleSubmit("submitted")}
                    disabled={submitting}
                  >
                    {submitting ? "..." : "Enregistrer"}
                  </button>
                  <button className="btn ghost" onClick={() => setShowDepositForm(false)}>
                    Retour
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
