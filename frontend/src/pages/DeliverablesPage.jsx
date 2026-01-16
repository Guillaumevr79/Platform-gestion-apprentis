import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiFetch } from "../api/client";
import { getDepositStatus } from "../api/admin.js";
import { downloadFile } from "../utils/fileDownload";
import { deleteDeliverable, updateDeliverable } from "../api/deliverables";
import { Folder, Download, Edit, Trash2, FileText } from 'react-feather';
import "../styles/deliverables.css";

export function DeliverablesPage() {
  const { user, token } = useAuth();
  const [deliverables, setDeliverables] = useState([]);
  const [depositZones, setDepositZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [depositStatus, setDepositStatus] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [showDepositForm, setShowDepositForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    file: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [editingDeliverable, setEditingDeliverable] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    if (token) {
      fetchDeliverables();
      fetchDepositZones();
      fetchDepositStatus();
    }
  }, [token]);

  const fetchDepositStatus = async () => {
    try {
      const status = await getDepositStatus('deliverable');
      setDepositStatus(status);
    } catch (err) {
      console.error('Erreur lors de la récupération du statut des zones de dépôt:', err);
    }
  };

  const fetchDeliverables = async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/deliverables/my-deliverables", { token });
      setDeliverables(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepositZones = async () => {
    try {
      const data = await apiFetch("/deposit-zones/my-zones", { token });
      // Filtrer pour ne garder que les zones de type "deliverable"
      const deliverableZones = (data || []).filter(zone => 
        zone.deposit_type === 'deliverable'
      );
      setDepositZones(deliverableZones);
    } catch (err) {
      console.error('Erreur lors de la récupération des zones de dépôt:', err);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      draft: { label: "Brouillon", class: "status-pending" },
      submitted: { label: "Soumis", class: "status-default" },
      validated: { label: "Validé", class: "status-approved" },
      pending: { label: "En attente", class: "status-pending" },
      approved: { label: "Approuvé", class: "status-approved" },
      rejected: { label: "Rejeté", class: "status-rejected" },
    };
    return badges[status] || { label: status, class: "status-default" };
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
    // Si on est en mode édition, utiliser handleUpdateDeliverable
    if (editingDeliverable) {
      return handleUpdateDeliverable(status);
    }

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
      // 1. Upload du fichier
      const uploadFormData = new FormData();
      uploadFormData.append("file", formData.file);

      const uploadResponse = await apiFetch("/uploads/upload", {
        method: "POST",
        token,
        body: uploadFormData,
        isFormData: true, // Indique que c'est du FormData
      });

      // 2. Créer le livrable avec l'URL du fichier
      const payload = {
        title: formData.title,
        description: formData.description,
        file_url: uploadResponse.file_url,
        file_name: uploadResponse.file_name,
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
      fetchDeliverables();

    } catch (err) {
      setError(err.message || "Erreur lors du dépôt");
    } finally {
      setSubmitting(false);
    }
  };

  const openDepositForm = () => {
    // Pré-remplir le titre avec le nom de la zone de dépôt
    setFormData({
      title: selectedZone?.template_name || "",
      description: "",
      file: null,
    });
    setShowDepositForm(true);
    setError(null);
  };

  const closeModal = () => {
    setSelectedZone(null);
    setShowDepositForm(false);
    setEditingDeliverable(null);
    resetForm();
    setError(null);
  };

  const handleDownloadFile = async (fileUrl, fileName) => {
    try {
      await downloadFile(fileUrl, fileName, token);
    } catch (err) {
      console.error('Erreur lors du téléchargement:', err);
      setError('Impossible de télécharger le fichier');
    }
  };

  const handleDeleteDeliverable = async (deliverableId) => {
    try {
      await deleteDeliverable(deliverableId, token);
      setSuccessMessage("Document supprimé avec succès");
      setConfirmDelete(null);
      fetchDeliverables();
    } catch (err) {
      setError(err.message || "Erreur lors de la suppression");
      setConfirmDelete(null);
    }
  };

  const handleEditDeliverable = (deliverable) => {
    setEditingDeliverable(deliverable);
    setFormData({
      title: deliverable.title,
      description: deliverable.description || "",
      file: null,
    });
    setShowDepositForm(true);
  };

  const handleUpdateDeliverable = async (status) => {
    if (!formData.title.trim()) {
      setError("Veuillez saisir un titre");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let fileUrl = editingDeliverable.file_url;
      let fileName = editingDeliverable.file_name;

      // Si un nouveau fichier est sélectionné, l'uploader
      if (formData.file) {
        const uploadFormData = new FormData();
        uploadFormData.append("file", formData.file);

        const uploadResponse = await apiFetch("/uploads/upload", {
          method: "POST",
          token,
          body: uploadFormData,
          isFormData: true,
        });

        fileUrl = uploadResponse.file_url;
        fileName = uploadResponse.file_name;
      }

      // Mettre à jour le livrable
      const payload = {
        title: formData.title,
        description: formData.description,
        file_url: fileUrl,
        file_name: fileName,
        file_type: formData.file ? (formData.file.type || formData.file.name.split('.').pop()) : editingDeliverable.file_type,
        status: status,
      };

      await updateDeliverable(editingDeliverable.id, payload, token);

      setSuccessMessage(
        status === "draft"
          ? "Document mis à jour en brouillon"
          : "Document mis à jour et soumis avec succès"
      );

      resetForm();
      setShowDepositForm(false);
      setEditingDeliverable(null);
      fetchDeliverables();

    } catch (err) {
      setError(err.message || "Erreur lors de la mise à jour");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="deliverables-page">
        <div className="loading">Chargement des livrables...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="deliverables-page">
        <div className="error-message">Erreur : {error}</div>
      </div>
    );
  }

  return (
    <div className="deliverables-page">
      <div className="page-header">
        <h1>Mes Livrables</h1>
        <p>Suivez l'état de vos livrables et documents</p>
      </div>

      {successMessage && (
        <div className="alert alert-success">
          {successMessage}
          <button className="alert-close" onClick={() => setSuccessMessage(null)}>×</button>
        </div>
      )}

      {depositStatus && !depositStatus.is_open && (
        <div className="alert alert-error" style={{ marginTop: '12px' }}>
          {depositStatus.message || `Les dépôts sont actuellement fermés (${depositStatus.zone_name || 'zone'}).`}
        </div>
      )}

      {deliverables.length === 0 && depositZones.length === 0 ? (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
          </svg>
          <h3>Aucun livrable pour le moment</h3>
          <p>Vos livrables et documents apparaîtront ici</p>
        </div>
      ) : (
        <>
          {/* Zones de dépôt de type deliverable */}
          {depositZones.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem', color: '#667eea' }}>
                Zones de dépôt
              </h2>
              <div className="deliverables-grid">
                {depositZones.map((zone) => (
                  <div 
                    key={`zone-${zone.id}`} 
                    className="deliverable-card" 
                    style={{ 
                      border: '2px solid #667eea',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSelectedZone(zone)}
                  >
                    <div className="deliverable-header">
                      <h3>{zone.template_name || "Zone de dépôt"}</h3>
                      <span className={`status-badge ${zone.is_open ? 'status-approved' : 'status-rejected'}`}>
                        {zone.is_open ? 'Ouverte' : 'Fermée'}
                      </span>
                    </div>
                    <p className="deliverable-desc">
                      {zone.template_description || "Aucune description"}
                    </p>
                    <div className="deliverable-footer">
                      <span className="deliverable-date">
                        <Folder size={16} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Livrables créés via templates */}
          {deliverables.length > 0 && (
            <div>
              <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem', color: '#667eea' }}>
                Mes livrables soumis
              </h2>
              <div className="deliverables-grid">
                {deliverables.map((deliverable) => {
                  const statusInfo = getStatusBadge(deliverable.status);
                  return (
                    <div key={deliverable.id} className="deliverable-card">
                      <div className="deliverable-header">
                        <h3>{deliverable.title || "Livrable sans titre"}</h3>
                        <span className={`status-badge ${statusInfo.class}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="deliverable-desc">
                        {deliverable.description || "Aucune description"}
                      </p>
                      <div className="deliverable-footer">
                        <span className="deliverable-date">
                          {new Date(deliverable.created_at).toLocaleDateString("fr-FR")}
                        </span>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {deliverable.file_url && (
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                handleDownloadFile(deliverable.file_url, deliverable.file_name);
                              }}
                              className="view-link"
                              style={{ 
                                background: 'none', 
                                border: 'none', 
                                color: 'var(--primary-color)',
                                cursor: 'pointer',
                                textDecoration: 'underline',
                                padding: 0
                              }}
                            >
                              <Download size={16} />
                            </button>
                          )}
                          {(deliverable.status === 'draft' || deliverable.can_edit) && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleEditDeliverable(deliverable);
                                }}
                                className="view-link"
                                style={{ 
                                  background: 'none', 
                                  border: 'none', 
                                  color: '#f59e0b',
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                  padding: 0
                                }}
                              >
                                <Edit size={16} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  setConfirmDelete(deliverable);
                                }}
                                className="view-link"
                                style={{ 
                                  background: 'none', 
                                  border: 'none', 
                                  color: '#ef4444',
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                  padding: 0
                                }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal de dépôt */}
      {(selectedZone || editingDeliverable) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingDeliverable 
                  ? `Éditer: ${editingDeliverable.title}` 
                  : (selectedZone?.template_name || "Zone de dépôt")}
              </h2>
              <button className="close-btn" onClick={closeModal}>×</button>
            </div>

            {!showDepositForm && selectedZone ? (
              <>
                <div className="modal-body">
                  <div className="detail-row">
                    <strong>Type :</strong> Livrable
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
                      <label htmlFor="file-input">
                        Fichier {editingDeliverable ? "(optionnel - laissez vide pour conserver l'actuel)" : "*"}
                      </label>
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
                      {editingDeliverable && !formData.file && editingDeliverable.file_name && (
                        <div className="file-preview" style={{ color: '#667eea' }}>
                          <FileText size={16} />
                          Fichier actuel: {editingDeliverable.file_name}
                        </div>
                      )}
                    </div>
                  </form>

                  <div className="form-help">
                    <strong>Brouillon</strong> : Enregistre en brouillon (visible uniquement par vous)<br />
                    <strong>Soumettre</strong> : Soumet le document pour validation (visible par vos tuteurs)
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    className="btn secondary"
                    onClick={() => handleSubmit("draft")}
                    disabled={submitting}
                  >
                    {submitting ? "..." : "Brouillon"}
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => handleSubmit("submitted")}
                    disabled={submitting}
                  >
                    {submitting ? "..." : "Soumettre"}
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

      {/* Modal de confirmation de suppression */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2>Confirmer la suppression</h2>
              <button className="close-btn" onClick={() => setConfirmDelete(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>Êtes-vous sûr de vouloir supprimer le document "{confirmDelete.title}" ?</p>
              <p style={{ color: '#ef4444', fontSize: '0.9rem', marginTop: '1rem' }}>
                Cette action est irréversible.
              </p>
            </div>
            <div className="modal-actions">
              <button
                className="btn"
                style={{ backgroundColor: '#ef4444', color: 'white' }}
                onClick={() => handleDeleteDeliverable(confirmDelete.id)}
              >
                Supprimer
              </button>
              <button className="btn ghost" onClick={() => setConfirmDelete(null)}>
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
