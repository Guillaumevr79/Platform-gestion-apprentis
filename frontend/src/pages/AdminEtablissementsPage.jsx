import { useState, useEffect } from "react";
import {
  listEtablissements,
  createEtablissement,
  updateEtablissement,
  deleteEtablissement
} from "../api/admin.js";
import "../styles/AdminPages.css";

export function AdminEtablissementsPage() {
  const [etablissements, setEtablissements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    postal_code: "",
    phone: "",
    email: ""
  });

  useEffect(() => {
    loadEtablissements();
  }, []);

  async function loadEtablissements() {
    try {
      setLoading(true);
      const data = await listEtablissements();
      setEtablissements(data);
      setError(null);
    } catch (err) {
      setError("Erreur lors du chargement des établissements");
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
      } else {
        await createEtablissement(formData);
      }
      await loadEtablissements();
      resetForm();
    } catch (err) {
      setError(editingId ? "Erreur lors de la modification" : "Erreur lors de la création");
      console.error(err);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cet établissement ?")) {
      return;
    }
    try {
      await deleteEtablissement(id);
      await loadEtablissements();
    } catch (err) {
      setError("Erreur lors de la suppression");
      console.error(err);
    }
  }

  if (loading) {
    return <div className="admin-page"><p>Chargement...</p></div>;
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>Gestion des Établissements</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Annuler" : "Nouvel Établissement"}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="admin-form-container">
          <h2>{editingId ? "Modifier l'établissement" : "Nouvel établissement"}</h2>
          <form onSubmit={handleSubmit} className="admin-form">
            <div className="form-group">
              <label htmlFor="name">Nom *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="address">Adresse</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="city">Ville</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="postal_code">Code postal</label>
              <input
                type="text"
                id="postal_code"
                name="postal_code"
                value={formData.postal_code}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="phone">Téléphone</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-primary">
                {editingId ? "Modifier" : "Créer"}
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
              <th>Téléphone</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {etablissements.length === 0 ? (
              <tr>
                <td colSpan="5" className="no-data">Aucun établissement trouvé</td>
              </tr>
            ) : (
              etablissements.map(etab => (
                <tr key={etab.id}>
                  <td>{etab.name}</td>
                  <td>{etab.city || "-"}</td>
                  <td>{etab.phone || "-"}</td>
                  <td>{etab.email || "-"}</td>
                  <td className="actions">
                    <button className="btn-edit" onClick={() => handleEdit(etab)}>
                      Modifier
                    </button>
                    <button className="btn-delete" onClick={() => handleDelete(etab.id)}>
                      Supprimer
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
