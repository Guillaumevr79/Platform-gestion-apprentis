import { useState, useEffect } from "react";
import { Plus, X, Edit2, Trash2 } from "react-feather";
import {
  listPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  listEtablissements
} from "../api/admin.js";
import "../styles/AdminPages.css";

export function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState([]);
  const [etablissements, setEtablissements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filterEtablissementId, setFilterEtablissementId] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    year: new Date().getFullYear(),
    description: "",
    etablissement_id: ""
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadPromotions();
  }, [filterEtablissementId]);

  async function loadData() {
    try {
      setLoading(true);

      // Load data sequentially to avoid SQLAlchemy session conflicts
      const promos = await listPromotions();
      setPromotions(promos);

      const etabs = await listEtablissements();
      setEtablissements(etabs);

      setError(null);
    } catch (err) {
      setError("Erreur lors du chargement des données");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadPromotions() {
    try {
      const etablissementId = filterEtablissementId ? parseInt(filterEtablissementId) : null;
      const data = await listPromotions(etablissementId);
      setPromotions(data);
    } catch (err) {
      setError("Erreur lors du chargement des promotions");
      console.error(err);
    }
  }

  function handleInputChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  function resetForm() {
    setFormData({
      name: "",
      year: new Date().getFullYear(),
      description: "",
      etablissement_id: ""
    });
    setEditingId(null);
    setShowForm(false);
  }

  function handleEdit(promotion) {
    setFormData({
      name: promotion.name,
      year: promotion.year,
      description: promotion.description || "",
      etablissement_id: promotion.etablissement_id.toString()
    });
    setEditingId(promotion.id);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        year: parseInt(formData.year),
        etablissement_id: parseInt(formData.etablissement_id)
      };
      if (editingId) {
        await updatePromotion(editingId, payload);
      } else {
        await createPromotion(payload);
      }
      await loadPromotions();
      resetForm();
    } catch (err) {
      setError(editingId ? "Erreur lors de la modification" : "Erreur lors de la création");
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette promotion ?")) {
      return;
    }
    try {
      await deletePromotion(id);
      await loadPromotions();
    } catch (err) {
      setError("Erreur lors de la suppression");
      console.error(err);
    }
  }

  function getEtablissementName(etablissementId) {
    const etab = etablissements.find(e => e.id === etablissementId);
    return etab ? etab.name : "-";
  }

  if (loading) {
    return <div className="admin-page"><p>Chargement...</p></div>;
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Gestion des Promotions</h1>
        <button 
          className="icon-button icon-add" 
          onClick={() => setShowForm(!showForm)} 
          title={showForm ? "Annuler" : "Nouvelle Promotion"}
        >
          {showForm ? <X /> : <Plus />}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{editingId ? "Modifier la promotion" : "Nouvelle promotion"}</h2>
            <form onSubmit={handleSubmit} className="admin-form">
            <div className="form-group">
              <label htmlFor="name">Nom *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Ex: Promo 2024"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="year">Année *</label>
              <input
                type="number"
                id="year"
                name="year"
                min="2000"
                max="2100"
                value={formData.year}
                onChange={handleInputChange}
                placeholder="2024"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="etablissement_id">Établissement *</label>
              <select
                id="etablissement_id"
                name="etablissement_id"
                value={formData.etablissement_id}
                onChange={handleInputChange}
                required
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
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Description de la promotion (optionnel)"
                rows="3"
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary" title={editingId ? "Modifier" : "Créer"}>
                {editingId ? "Modifier" : "Créer"}
              </button>
              <button type="button" className="btn-secondary" onClick={resetForm} title="Annuler">
                Annuler
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {!showForm && (
        <>
          <div className="admin-filters">
            <label>
              Filtrer par établissement:
              <select
                value={filterEtablissementId}
                onChange={(e) => setFilterEtablissementId(e.target.value)}
              >
                <option value="">Tous les établissements</option>
                {etablissements.map(etab => (
                  <option key={etab.id} value={etab.id}>
                    {etab.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Année</th>
                  <th>Établissement</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {promotions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="no-data">Aucune promotion trouvée</td>
                  </tr>
                ) : (
                  promotions.map(promo => (
                    <tr key={promo.id}>
                      <td>{promo.name}</td>
                      <td>{promo.year}</td>
                      <td>{getEtablissementName(promo.etablissement_id)}</td>
                      <td>{promo.description || "-"}</td>
                      <td className="actions">
                        <div className="table-actions">
                          <button className="icon-button icon-edit" onClick={() => handleEdit(promo)} title="Modifier">
                            <Edit2 />
                          </button>
                          <button className="icon-button icon-delete" onClick={() => handleDelete(promo.id)} title="Supprimer">
                            <Trash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
