import { useState, useEffect } from 'react';
import {
  listDepositZoneTemplates,
  createDepositZoneTemplate,
  updateDepositZoneTemplate,
  deleteDepositZoneTemplate,
  listZonesByTemplate,
  updateDepositZone,
  toggleAllZones,
  listPromotions
} from '../../api/admin.js';
import '../../styles/DepositZoneManager.css';

export default function DepositZoneManager() {
  const [templates, setTemplates] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [zones, setZones] = useState([]);

  // Formulaire de création/édition de template
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    deposit_type: 'both',
    promotion_id: '',
    start_date: '',
    end_date: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [templatesData, promosData] = await Promise.all([
        listDepositZoneTemplates(),
        listPromotions()
      ]);

      setTemplates(templatesData);
      setPromotions(promosData);
    } catch (err) {
      setError(`Erreur de chargement: ${err.message}`);
      console.error('Erreur:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadZones = async (templateId) => {
    try {
      const zonesData = await listZonesByTemplate(templateId);
      setZones(zonesData);
    } catch (err) {
      setError(`Erreur de chargement des zones: ${err.message}`);
      console.error('Erreur:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const payload = {
        name: formData.name,
        description: formData.description || null,
        deposit_type: formData.deposit_type,
        promotion_id: parseInt(formData.promotion_id),
        start_date: formData.start_date || null,
        end_date: formData.end_date || null
      };

      if (editingTemplate) {
        await updateDepositZoneTemplate(editingTemplate.id, payload);
      } else {
        await createDepositZoneTemplate(payload);
      }

      setShowCreateForm(false);
      setEditingTemplate(null);
      resetForm();
      loadData();
    } catch (err) {
      setError(`Erreur lors de l'enregistrement: ${err.message}`);
      console.error('Erreur:', err);
    }
  };

  const handleEdit = (template) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || '',
      deposit_type: template.deposit_type,
      promotion_id: template.promotion_id.toString(),
      start_date: template.start_date || '',
      end_date: template.end_date || ''
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (templateId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce template et toutes ses zones ?')) {
      return;
    }

    try {
      await deleteDepositZoneTemplate(templateId);
      if (selectedTemplate?.id === templateId) {
        setSelectedTemplate(null);
        setZones([]);
      }
      loadData();
    } catch (err) {
      setError(`Erreur lors de la suppression: ${err.message}`);
      console.error('Erreur:', err);
    }
  };

  const handleToggleAll = async (template, isOpen) => {
    const message = isOpen ? null : prompt('Message de fermeture (optionnel):');

    try {
      await toggleAllZones(template.id, {
        is_open: isOpen,
        closure_message: message
      });
      if (selectedTemplate?.id === template.id) {
        await loadZones(template.id);
      }
    } catch (err) {
      setError(`Erreur lors du changement de statut: ${err.message}`);
      console.error('Erreur:', err);
    }
  };

  const handleToggleZone = async (zone) => {
    try {
      await updateDepositZone(zone.id, {
        is_open: !zone.is_open,
        closure_message: zone.closure_message
      });
      await loadZones(selectedTemplate.id);
    } catch (err) {
      setError(`Erreur lors du changement de statut: ${err.message}`);
      console.error('Erreur:', err);
    }
  };

  const handleViewZones = async (template) => {
    setSelectedTemplate(template);
    await loadZones(template.id);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      deposit_type: 'both',
      promotion_id: '',
      start_date: '',
      end_date: ''
    });
  };

  const getPromotionName = (promotionId) => {
    const promo = promotions.find(p => p.id === promotionId);
    return promo ? `${promo.name} (${promo.year})` : `Promotion #${promotionId}`;
  };

  const getDepositTypeLabel = (type) => {
    const labels = {
      journal: 'Journaux uniquement',
      deliverable: 'Livrables uniquement',
      both: 'Journaux et Livrables'
    };
    return labels[type] || type;
  };

  if (loading) {
    return <div className="loading">Chargement des zones de dépôt...</div>;
  }

  return (
    <div className="deposit-zone-manager">
      <div className="manager-header">
        <h2>Gestion des Zones de Dépôt</h2>
        <div>
          {selectedTemplate && (
            <button
              className="btn-secondary"
              onClick={() => {
                setSelectedTemplate(null);
                setZones([]);
              }}
              style={{ marginRight: '10px' }}
            >
              ← Retour aux templates
            </button>
          )}
          {!selectedTemplate && (
            <button
              className="btn-primary"
              onClick={() => {
                resetForm();
                setEditingTemplate(null);
                setShowCreateForm(true);
              }}
            >
              + Nouveau Template
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {showCreateForm && (
        <div className="zone-form-modal">
          <div className="zone-form-content">
            <h3>{editingTemplate ? 'Modifier le template' : 'Créer un nouveau template'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nom du template *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                  placeholder="Ex: Zone Journal Semestre 1 2025"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows="3"
                  placeholder="Description de la zone de dépôt"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Type de dépôt *</label>
                  <select
                    value={formData.deposit_type}
                    onChange={(e) => setFormData({...formData, deposit_type: e.target.value})}
                    required
                  >
                    <option value="both">Journaux et Livrables</option>
                    <option value="journal">Journaux uniquement</option>
                    <option value="deliverable">Livrables uniquement</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Promotion *</label>
                  <select
                    value={formData.promotion_id}
                    onChange={(e) => setFormData({...formData, promotion_id: e.target.value})}
                    required
                  >
                    <option value="">-- Sélectionner une promotion --</option>
                    {promotions.map(promo => (
                      <option key={promo.id} value={promo.id}>
                        {promo.name} ({promo.year})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Date de début (optionnel)</label>
                  <input
                    type="datetime-local"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Date de fin (optionnel)</label>
                  <input
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingTemplate ? 'Mettre à jour' : 'Créer'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingTemplate(null);
                    resetForm();
                  }}
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!selectedTemplate ? (
        // Vue: Liste des templates
        <div className="zones-list">
          {templates.length === 0 ? (
            <div className="empty-state">
              <p>Aucun template de zone configuré</p>
              <p>Créez un template pour contrôler les périodes de rendu par promotion.</p>
            </div>
          ) : (
            <div className="zones-grid">
              {templates.map(template => (
                <div key={template.id} className="zone-card">
                  <div className="zone-header">
                    <h3>{template.name}</h3>
                  </div>

                  {template.description && (
                    <p className="zone-description">{template.description}</p>
                  )}

                  <div className="zone-details">
                    <div className="detail-item">
                      <strong>Type:</strong> {getDepositTypeLabel(template.deposit_type)}
                    </div>
                    <div className="detail-item">
                      <strong>Promotion:</strong> {getPromotionName(template.promotion_id)}
                    </div>
                    {template.start_date && (
                      <div className="detail-item">
                        <strong>Début:</strong> {new Date(template.start_date).toLocaleString('fr-FR')}
                      </div>
                    )}
                    {template.end_date && (
                      <div className="detail-item">
                        <strong>Fin:</strong> {new Date(template.end_date).toLocaleString('fr-FR')}
                      </div>
                    )}
                  </div>

                  <div className="zone-actions">
                    <button
                      className="btn-primary"
                      onClick={() => handleViewZones(template)}
                    >
                      Voir les zones
                    </button>
                    <button
                      className="btn-toggle open"
                      onClick={() => handleToggleAll(template, true)}
                    >
                      Tout ouvrir
                    </button>
                    <button
                      className="btn-toggle close"
                      onClick={() => handleToggleAll(template, false)}
                    >
                      Tout fermer
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => handleEdit(template)}
                    >
                      Modifier
                    </button>
                    <button
                      className="btn-danger"
                      onClick={() => handleDelete(template.id)}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Vue: Zones individuelles d'un template
        <div className="zones-list">
          <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f0f0f0', borderRadius: '8px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>{selectedTemplate.name}</h3>
            <p style={{ margin: 0, color: '#666' }}>
              {getPromotionName(selectedTemplate.promotion_id)} - {getDepositTypeLabel(selectedTemplate.deposit_type)}
            </p>
          </div>

          {zones.length === 0 ? (
            <div className="empty-state">
              <p>Aucune zone trouvée pour ce template</p>
            </div>
          ) : (
            <div className="zones-grid">
              {zones.map(zone => (
                <div key={zone.id} className={`zone-card ${zone.is_open ? 'open' : 'closed'}`}>
                  <div className="zone-header">
                    <h3>Apprenti #{zone.apprenti_id}</h3>
                    <span className={`status-badge ${zone.is_open ? 'open' : 'closed'}`}>
                      {zone.is_open ? '🟢 Ouvert' : '🔴 Fermé'}
                    </span>
                  </div>

                  {!zone.is_open && zone.closure_message && (
                    <div className="detail-item closure-msg">
                      <strong>Message:</strong> {zone.closure_message}
                    </div>
                  )}

                  <div className="zone-actions">
                    <button
                      className={`btn-toggle ${zone.is_open ? 'close' : 'open'}`}
                      onClick={() => handleToggleZone(zone)}
                    >
                      {zone.is_open ? 'Fermer' : 'Ouvrir'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
