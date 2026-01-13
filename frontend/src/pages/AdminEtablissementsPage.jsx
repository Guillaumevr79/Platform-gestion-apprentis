import { useState, useEffect, useContext } from "react";
import { Plus, X, Edit2, Trash2, Home } from "react-feather";
import { AuthContext } from "../context/AuthContext.jsx";
import {
  listEtablissements,
  createEtablissement,
  updateEtablissement,
  deleteEtablissement
} from "../api/admin.js";
import "../styles/AdminPages.css";

export function AdminEtablissementsPage() {
  const { user } = useContext(AuthContext);
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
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
    email: "",
    logo_url: ""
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
      email: "",
      logo_url: ""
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
      email: etablissement.email || "",
      logo_url: etablissement.logo_url || ""
    });
    setEditingId(etablissement.id);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      let submitData = { ...formData };

      if (editingId) {
        await updateEtablissement(editingId, submitData);
      } else {
        if (!isSuperAdmin) {
          setError("Seul l'administrateur peut créer des établissements");
          return;
        }
        await createEtablissement(submitData);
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
        {isSuperAdmin && (
          <button 
            className="icon-button icon-add" 
            onClick={() => setShowForm(!showForm)} 
            title={showForm ? "Annuler" : "Nouvel Établissement"}
          >
            {showForm ? <X /> : <Plus />}
          </button>
        )}
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content">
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
                  placeholder="Nom de l'établissement"
                />
              </div>

              <div className="form-group">
                <label htmlFor="logo_url">URL Logo</label>
                <input
                  type="url"
                  id="logo_url"
                  name="logo_url"
                  value={formData.logo_url}
                  onChange={handleInputChange}
                  placeholder="https://example.com/logo.png"
                />
                {formData.logo_url && (
                  <div className="logo-preview">
                    <img src={formData.logo_url} alt="Aperçu du logo" onError={(e) => e.target.style.display = 'none'} />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="address">Adresse</label>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Adresse"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="city">Ville</label>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="Ville"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="postal_code">Code Postal</label>
                  <input
                    type="text"
                    id="postal_code"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleInputChange}
                    placeholder="Code Postal"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="phone">Téléphone</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Téléphone"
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
                    placeholder="Email"
                  />
                </div>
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
        </div>
      )}

      <div className="etablissements-grid">
        {etablissements.map(etablissement => (
          <div key={etablissement.id} className="etablissement-card">
            <div className="card-logo">
              {etablissement.logo_url ? (
                <img src={etablissement.logo_url} alt={etablissement.name} className="logo-image" />
              ) : (
                <div className="logo-placeholder">
                  <Home size={48} />
                </div>
              )}
            </div>

            <div className="card-content">
              <h3>{etablissement.name}</h3>
              
              {etablissement.address && (
                <p className="card-info"><strong>Adresse:</strong> {etablissement.address}</p>
              )}
              
              {(etablissement.city || etablissement.postal_code) && (
                <p className="card-info">
                  <strong>Localité:</strong> {etablissement.city} {etablissement.postal_code && `(${etablissement.postal_code})`}
                </p>
              )}

              {etablissement.phone && (
                <p className="card-info"><strong>Téléphone:</strong> {etablissement.phone}</p>
              )}

              {etablissement.email && (
                <p className="card-info"><strong>Email:</strong> <a href={`mailto:${etablissement.email}`}>{etablissement.email}</a></p>
              )}
            </div>

            <div className="card-actions">
              <button 
                className="icon-button icon-edit" 
                onClick={() => handleEdit(etablissement)} 
                title="Modifier"
              >
                <Edit2 size={20} />
              </button>
              {isSuperAdmin && (
                <button 
                  className="icon-button icon-delete" 
                  onClick={() => handleDelete(etablissement.id)} 
                  title="Supprimer"
                >
                  <Trash2 size={20} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {etablissements.length === 0 && !loading && (
        <div className="empty-state">
          <p>Aucun établissement trouvé.</p>
        </div>
      )}
    </div>
  );
}
