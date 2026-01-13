import { useState, useEffect } from "react";
import {
  listAllEtablissements,
  createEtablissement,
  updateEtablissement,
  archiveEtablissement,
  unarchiveEtablissement,
  deleteEtablissement,
  listCoordinatrices,
  assignEtablissementToCoordinatrice,
  unassignEtablissementFromCoordinatrice,
  getCoordinatriceEtablissements
} from "../api/superAdmin.js";
import "../styles/AdminPages.css";
import "../styles/SuperAdminPage.css";

export function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState("etablissements");
  const [etablissements, setEtablissements] = useState([]);
  const [coordinatrices, setCoordinatrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [selectedCoordinatrice, setSelectedCoordinatrice] = useState(null);
  const [coordinatriceEtablissements, setCoordinatriceEtablissements] = useState([]);

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    postal_code: "",
    phone: "",
    email: ""
  });

  useEffect(() => {
    loadData();
  }, [activeTab, includeArchived]);

  async function loadData() {
    try {
      setLoading(true);
      if (activeTab === "etablissements") {
        const data = await listAllEtablissements(includeArchived);
        setEtablissements(data);
      } else if (activeTab === "coordinatrices") {
        const [coordData, etabData] = await Promise.all([
          listCoordinatrices(),
          listAllEtablissements(false)
        ]);
        setCoordinatrices(coordData);
        setEtablissements(etabData);
      }
      setError(null);
    } catch (err) {
      setError("Erreur lors du chargement des données");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  function resetForm() {
    setFormData({
      name: "",
      address: "",
      city: "",
      postal_code: "",
      phone: "",
      email: ""
    });
    setEditingId(null);
    setShowForm(false);
  }

  function handleEdit(etablissement) {
    setFormData({
      name: etablissement.name,
      address: etablissement.address || "",
      city: etablissement.city || "",
      postal_code: etablissement.postal_code || "",
      phone: etablissement.phone || "",
      email: etablissement.email || ""
    });
    setEditingId(etablissement.id);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) {
        await updateEtablissement(editingId, formData);
        showSuccess("Établissement mis à jour avec succès");
      } else {
        await createEtablissement(formData);
        showSuccess("Établissement créé avec succès");
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError("Erreur lors de l'enregistrement");
      console.error(err);
    }
  }

  async function handleArchive(id) {
    if (!confirm("Voulez-vous vraiment archiver cet établissement ?")) return;
    try {
      await archiveEtablissement(id);
      showSuccess("Établissement archivé");
      await loadData();
    } catch (err) {
      setError("Erreur lors de l'archivage");
      console.error(err);
    }
  }

  async function handleUnarchive(id) {
    try {
      await unarchiveEtablissement(id);
      showSuccess("Établissement désarchivé");
      await loadData();
    } catch (err) {
      setError("Erreur lors du désarchivage");
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!confirm("ATTENTION : Supprimer définitivement cet établissement ? Cette action est irréversible !")) return;
    try {
      await deleteEtablissement(id);
      showSuccess("Établissement supprimé définitivement");
      await loadData();
    } catch (err) {
      setError("Erreur lors de la suppression");
      console.error(err);
    }
  }

  async function handleSelectCoordinatrice(coordinatriceId) {
    setSelectedCoordinatrice(coordinatriceId);
    try {
      const etabs = await getCoordinatriceEtablissements(coordinatriceId);
      setCoordinatriceEtablissements(etabs);
    } catch (err) {
      setError("Erreur lors du chargement des établissements de la coordinatrice");
      console.error(err);
    }
  }

  async function handleAssignEtablissement(coordinatriceId, etablissementId) {
    try {
      await assignEtablissementToCoordinatrice(coordinatriceId, etablissementId);
      showSuccess("Établissement assigné avec succès");
      await handleSelectCoordinatrice(coordinatriceId);
    } catch (err) {
      setError("Erreur lors de l'assignation");
      console.error(err);
    }
  }

  async function handleUnassignEtablissement(coordinatriceId, etablissementId) {
    try {
      await unassignEtablissementFromCoordinatrice(coordinatriceId, etablissementId);
      showSuccess("Établissement retiré avec succès");
      await handleSelectCoordinatrice(coordinatriceId);
    } catch (err) {
      setError("Erreur lors du retrait");
      console.error(err);
    }
  }

  function showSuccess(message) {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  }

  if (loading) {
    return (
      <div className="super-admin-page">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="super-admin-page">
      <div className="admin-header">
        <h1>
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
            <polyline points="2 17 12 22 22 17"></polyline>
            <polyline points="2 12 12 17 22 12"></polyline>
          </svg>
          Super Administration
        </h1>
        <p className="admin-subtitle">Gestion globale de la plateforme</p>
      </div>

      {error && (
        <div className="alert alert-error">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          {error}
        </div>
      )}
      
      {successMessage && (
        <div className="alert alert-success">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          {successMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="admin-tabs">
        <button 
          className={`admin-tab ${activeTab === "etablissements" ? "active" : ""}`}
          onClick={() => setActiveTab("etablissements")}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          Établissements
        </button>
        <button 
          className={`admin-tab ${activeTab === "coordinatrices" ? "active" : ""}`}
          onClick={() => setActiveTab("coordinatrices")}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          Coordinatrices
        </button>
      </div>

      {/* Tab: Établissements */}
      {activeTab === "etablissements" && (
        <div className="tab-content">
          <div className="admin-filters">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
              />
              <span>Afficher les établissements archivés</span>
            </label>
            <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
              {showForm ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                  Annuler
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18"/>
                    <path d="M9 8h1"/>
                    <path d="M9 12h1"/>
                    <path d="M9 16h1"/>
                    <path d="M14 8h1"/>
                    <path d="M14 12h1"/>
                    <path d="M14 16h1"/>
                    <path d="M6 21V3h12v18"/>
                  </svg>
                  Nouvel Établissement
                </>
              )}
            </button>
          </div>

          {showForm && (
            <div className="admin-form-container">
              <div className="form-header">
                <div className="form-header-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18"/>
                    <path d="M9 8h1"/>
                    <path d="M9 12h1"/>
                    <path d="M9 16h1"/>
                    <path d="M14 8h1"/>
                    <path d="M14 12h1"/>
                    <path d="M14 16h1"/>
                    <path d="M6 21V3h12v18"/>
                  </svg>
                </div>
                <div className="form-header-text">
                  <h2>{editingId ? "Modifier l'établissement" : "Nouvel établissement"}</h2>
                  <p>{editingId ? "Modifiez les informations de l'établissement" : "Créez un nouvel établissement pour votre organisation"}</p>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="admin-form">
                <div className="form-group">
                  <label>Nom *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Adresse</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Ville</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Code Postal</label>
                  <input
                    type="text"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Téléphone</label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    {editingId ? "Mettre à jour" : "Créer"}
                  </button>
                  <button type="button" className="btn-secondary" onClick={resetForm}>
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Ville</th>
                  <th>Email</th>
                  <th>Téléphone</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {etablissements.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      Aucun établissement trouvé
                    </td>
                  </tr>
                ) : (
                  etablissements.map(etab => (
                    <tr key={etab.id}>
                      <td><strong>{etab.name}</strong></td>
                      <td>{etab.city || "—"}</td>
                      <td>{etab.email || "—"}</td>
                      <td>{etab.phone || "—"}</td>
                      <td>
                        <span className={`status-badge ${etab.archived ? "status-archived" : "status-active"}`}>
                          {etab.archived ? "Archivé" : "Actif"}
                        </span>
                      </td>
                      <td className="table-actions">
                        <button className="btn-icon btn-edit" onClick={() => handleEdit(etab)} title="Modifier">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                          </svg>
                        </button>
                        {etab.archived ? (
                          <button className="btn-icon btn-unarchive" onClick={() => handleUnarchive(etab.id)} title="Désarchiver">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                              <line x1="9" y1="9" x2="15" y2="15"></line>
                              <line x1="15" y1="9" x2="9" y2="15"></line>
                            </svg>
                          </button>
                        ) : (
                          <button className="btn-icon btn-archive" onClick={() => handleArchive(etab.id)} title="Archiver">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="21 8 21 21 3 21 3 8"></polyline>
                              <rect x="1" y="3" width="22" height="5"></rect>
                              <line x1="10" y1="12" x2="14" y2="12"></line>
                            </svg>
                          </button>
                        )}
                        <button className="btn-icon btn-delete" onClick={() => handleDelete(etab.id)} title="Supprimer définitivement">
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Coordinatrices */}
      {activeTab === "coordinatrices" && (
        <div className="tab-content">
          <div className="coordinatrices-grid">
            <div className="coordinatrices-sidebar">
              <h2 className="section-title">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                Coordinatrices ({coordinatrices.length})
              </h2>
              {coordinatrices.length === 0 ? (
                <div className="empty-state-small">
                  <p>Aucune coordinatrice trouvée</p>
                </div>
              ) : (
                <div className="coordinatrice-list">
                  {coordinatrices.map(coord => (
                    <div 
                      key={coord.id} 
                      className={`coordinatrice-card ${selectedCoordinatrice === coord.id ? "selected" : ""}`}
                      onClick={() => handleSelectCoordinatrice(coord.id)}
                    >
                      <div className="coordinatrice-avatar">
                        {(coord.first_name?.[0] || coord.full_name?.[0] || "?").toUpperCase()}
                      </div>
                      <div className="coordinatrice-info">
                        <h3>{coord.full_name || `${coord.first_name} ${coord.last_name}`}</h3>
                        <p className="coordinatrice-email">{coord.email}</p>
                        <span className="coordinatrice-count">
                          {coord.etablissements_count} établissement{coord.etablissements_count > 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="coordinatrices-content">
              {!selectedCoordinatrice ? (
                <div className="empty-state-large">
                  <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                  <h3>Sélectionnez une coordinatrice</h3>
                  <p>Choisissez une coordinatrice dans la liste pour gérer ses établissements assignés</p>
                </div>
              ) : (
                <>
                  <h2 className="section-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                    Établissements assignés
                  </h2>
                  
                  {coordinatriceEtablissements.length === 0 ? (
                    <div className="empty-state-small">
                      <p>Aucun établissement assigné à cette coordinatrice</p>
                    </div>
                  ) : (
                    <div className="etablissements-assigned-grid">
                      {coordinatriceEtablissements.map(etab => (
                        <div key={etab.id} className="etablissement-assigned-card">
                          <div className="card-header">
                            <h3>{etab.name}</h3>
                            <button
                              className="btn-icon btn-remove"
                              onClick={() => handleUnassignEtablissement(selectedCoordinatrice, etab.id)}
                              title="Retirer l'établissement"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                              </svg>
                            </button>
                          </div>
                          <div className="card-details">
                            {etab.city && (
                              <div className="detail-item">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                  <circle cx="12" cy="10" r="3"></circle>
                                </svg>
                                <span>{etab.city}</span>
                              </div>
                            )}
                            {etab.email && (
                              <div className="detail-item">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                  <polyline points="22,6 12,13 2,6"></polyline>
                                </svg>
                                <span>{etab.email}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="assign-section">
                    <h3 className="subsection-title">Assigner un nouvel établissement</h3>
                    <div className="select-wrapper">
                      <select
                        className="select-etablissement"
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAssignEtablissement(selectedCoordinatrice, parseInt(e.target.value));
                            e.target.value = "";
                          }
                        }}
                        defaultValue=""
                      >
                        <option value="">Sélectionner un établissement...</option>
                        {etablissements
                          .filter(e => !coordinatriceEtablissements.find(ce => ce.id === e.id))
                          .map(etab => (
                            <option key={etab.id} value={etab.id}>
                              {etab.name} {etab.city ? `- ${etab.city}` : ""}
                            </option>
                          ))}
                      </select>
                      <svg className="select-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
