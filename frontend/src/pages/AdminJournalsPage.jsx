import { useState, useEffect } from "react";
import {
  listEtablissements,
  listPromotions,
  listJournalTemplates,
  createJournalTemplate,
  updateJournalTemplate,
  deleteJournalTemplate
} from "../api/admin.js";
import "../styles/AdminPages.css";

export function AdminJournalsPage() {
  const [etablissements, setEtablissements] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [selectedEtablissementId, setSelectedEtablissementId] = useState("");
  const [selectedPromotionId, setSelectedPromotionId] = useState("");
  const [filteredPromotions, setFilteredPromotions] = useState([]);
  const [formData, setFormData] = useState({
    etablissement_id: "",
    promotion_id: "",
    title: "",
    description: "",
    deadline: ""
  });
  const [formPromotions, setFormPromotions] = useState([]);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedEtablissementId) {
      const promos = promotions.filter(p => p.etablissement_id === parseInt(selectedEtablissementId));
      setFilteredPromotions(promos);
      setSelectedPromotionId(""); // Reset promotion selection
    } else {
      setFilteredPromotions(promotions);
      setSelectedPromotionId("");
    }
  }, [selectedEtablissementId, promotions]);

  useEffect(() => {
    if (selectedPromotionId) {
      loadTemplatesByPromotion();
    } else {
      loadAllTemplates();
    }
  }, [selectedPromotionId]);

  async function loadInitialData() {
    try {
      setLoading(true);

      // Load data sequentially to avoid SQLAlchemy session conflicts
      const etabs = await listEtablissements();
      setEtablissements(etabs);

      const promos = await listPromotions();
      setPromotions(promos);

      const temps = await listJournalTemplates();
      setTemplates(temps);

      setError(null);
    } catch (err) {
      setError("Erreur lors du chargement des données");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadTemplatesByPromotion() {
    try {
      const data = await listJournalTemplates(parseInt(selectedPromotionId));
      setTemplates(data);
    } catch (err) {
      setError("Erreur lors du chargement des templates");
      console.error(err);
    }
  }

  async function loadAllTemplates() {
    try {
      const data = await listJournalTemplates();
      setTemplates(data);
    } catch (err) {
      setError("Erreur lors du chargement des templates");
      console.error(err);
    }
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Quand on change l'établissement dans le formulaire, filtrer les promotions
    if (name === "etablissement_id") {
      if (value) {
        const promos = promotions.filter(p => p.etablissement_id === parseInt(value));
        setFormPromotions(promos);
      } else {
        setFormPromotions([]);
      }
      // Reset la promotion sélectionnée
      setFormData(prev => ({ ...prev, promotion_id: "" }));
    }
  }

  function resetForm() {
    setFormData({
      etablissement_id: "",
      promotion_id: "",
      title: "",
      description: "",
      deadline: ""
    });
    setFormPromotions([]);
    setShowForm(false);
    setEditingTemplate(null);
  }

  function handleEdit(template) {
    setEditingTemplate(template);

    // Trouver l'établissement de la promotion
    const promo = promotions.find(p => p.id === template.promotion_id);
    const etablissementId = promo ? promo.etablissement_id.toString() : "";

    // Filtrer les promotions pour cet établissement
    if (etablissementId) {
      const promos = promotions.filter(p => p.etablissement_id === parseInt(etablissementId));
      setFormPromotions(promos);
    }

    setFormData({
      etablissement_id: etablissementId,
      promotion_id: template.promotion_id.toString(),
      title: template.title,
      description: template.description,
      deadline: template.deadline.split('T')[0]
    });
    setShowForm(true);
  }

  async function handleDelete(templateId) {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce template ? Tous les journaux associés seront également supprimés.")) {
      return;
    }

    try {
      await deleteJournalTemplate(templateId);
      if (selectedPromotionId) {
        await loadTemplatesByPromotion();
      } else {
        await loadAllTemplates();
      }
      setError(null);
    } catch (err) {
      setError("Erreur lors de la suppression du template");
      console.error(err);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const payload = {
        promotion_id: parseInt(formData.promotion_id),
        title: formData.title,
        description: formData.description,
        deadline: new Date(formData.deadline).toISOString()
      };

      if (editingTemplate) {
        await updateJournalTemplate(editingTemplate.id, payload);
      } else {
        await createJournalTemplate(payload);
      }

      if (selectedPromotionId) {
        await loadTemplatesByPromotion();
      } else {
        await loadAllTemplates();
      }

      resetForm();
      setError(null);
    } catch (err) {
      setError(`Erreur lors de ${editingTemplate ? 'la modification' : 'la création'} du template`);
      console.error(err);
    }
  }

  function getPromotionName(promotionId) {
    const promo = promotions.find(p => p.id === promotionId);
    return promo ? `${promo.name} (${promo.year})` : "-";
  }

  function getEtablissementName(promotionId) {
    const promo = promotions.find(p => p.id === promotionId);
    if (!promo) return "-";
    const etab = etablissements.find(e => e.id === promo.etablissement_id);
    return etab ? etab.name : "-";
  }

  function formatDate(dateString) {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("fr-FR");
  }

  if (loading) {
    return <div className="admin-page"><p>Chargement...</p></div>;
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Gestion des Templates de Journaux</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Annuler" : "Nouveau Template"}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="admin-form-container">
          <h2>{editingTemplate ? "Modifier" : "Créer"} un template de journal</h2>
          <form onSubmit={handleSubmit} className="admin-form">
            <div className="form-group">
              <label htmlFor="etablissement_id">Établissement *</label>
              <select
                id="etablissement_id"
                name="etablissement_id"
                value={formData.etablissement_id}
                onChange={handleInputChange}
                required
                disabled={editingTemplate !== null}
              >
                <option value="">-- Sélectionner un établissement --</option>
                {etablissements.map(etab => (
                  <option key={etab.id} value={etab.id}>
                    {etab.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="promotion_id">Promotion *</label>
              <select
                id="promotion_id"
                name="promotion_id"
                value={formData.promotion_id}
                onChange={handleInputChange}
                required
                disabled={editingTemplate !== null || !formData.etablissement_id}
              >
                <option value="">
                  {formData.etablissement_id
                    ? "-- Sélectionner une promotion --"
                    : "-- Sélectionner d'abord un établissement --"}
                </option>
                {formPromotions.map(promo => (
                  <option key={promo.id} value={promo.id}>
                    {promo.name} ({promo.year})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="title">Titre *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Ex: Journal de formation - Semaine 1"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="deadline">Date limite *</label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                value={formData.deadline}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="description">Instructions pour les apprentis *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="4"
                placeholder="Instructions pour les apprentis..."
                required
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary">
                {editingTemplate ? "Modifier" : "Créer"}
              </button>
              <button type="button" className="btn-secondary" onClick={resetForm}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-filters">
        <div className="filter-group">
          <label>
            Établissement:
            <select
              value={selectedEtablissementId}
              onChange={(e) => setSelectedEtablissementId(e.target.value)}
            >
              <option value="">-- Tous les établissements --</option>
              {etablissements.map(etab => (
                <option key={etab.id} value={etab.id}>
                  {etab.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="filter-group">
          <label>
            Promotion:
            <select
              value={selectedPromotionId}
              onChange={(e) => setSelectedPromotionId(e.target.value)}
              disabled={!selectedEtablissementId && filteredPromotions.length > 0}
            >
              <option value="">
                {selectedEtablissementId
                  ? "-- Toutes les promotions de l'établissement --"
                  : "-- Toutes les promotions --"}
              </option>
              {filteredPromotions.map(promo => (
                <option key={promo.id} value={promo.id}>
                  {promo.name} ({promo.year})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Promotion</th>
              <th>Établissement</th>
              <th>Date limite</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {templates.length === 0 ? (
              <tr>
                <td colSpan="5" className="no-data">Aucun template trouvé</td>
              </tr>
            ) : (
              templates.map(template => (
                <tr key={template.id}>
                  <td>{template.title}</td>
                  <td>{getPromotionName(template.promotion_id)}</td>
                  <td>{getEtablissementName(template.promotion_id)}</td>
                  <td>{formatDate(template.deadline)}</td>
                  <td className="actions-cell">
                    <button
                      className="btn-edit"
                      onClick={() => handleEdit(template)}
                      title="Modifier"
                    >
                      ✏️
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDelete(template.id)}
                      title="Supprimer"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
