import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  getCompetenceCategories,
  listTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate
} from '../../api/competenceTemplates';
import ConfirmModal from '../common/ConfirmModal';
import './TemplateManager.css';

/**
 * Gestionnaire de templates de compétences
 * Réservé à la coordinatrice
 */
const TemplateManager = () => {
  const { token, user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSemester, setFilterSemester] = useState('all');

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    display_order: 1,
    semester: 'S1',
    is_active: true
  });
  
  const [newCategory, setNewCategory] = useState('');
  const [isNewCategory, setIsNewCategory] = useState(false);

  // Modals de confirmation
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, templateId: null, templateName: '' });
  const [deleteCategoryModal, setDeleteCategoryModal] = useState({ isOpen: false, category: '' });

  // État pour les catégories repliées/dépliées
  const [collapsedCategories, setCollapsedCategories] = useState(new Set());

  // Vérifier que l'utilisateur est coordinatrice
  useEffect(() => {
    if (user && user.role !== 'coordinatrice') {
      setError('Accès refusé. Seule la coordinatrice peut gérer les templates.');
    }
  }, [user]);

  // Charger les catégories et templates
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const templatesData = await listTemplates({ skip: 0, limit: 200 }, token);
        setTemplates(templatesData);
        
        // Extraire les catégories uniques des templates existants
        const uniqueCategories = [...new Set(templatesData.map(t => t.category))].sort();
        setCategories(uniqueCategories);
        
        setError(null);
      } catch (err) {
        console.error('Erreur chargement:', err);
        setError('Impossible de charger les données');
      } finally {
        setLoading(false);
      }
    };

    if (token && user?.role === 'coordinatrice') {
      fetchData();
    }
  }, [token, user]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Utiliser la nouvelle catégorie si elle est saisie
      const finalData = {
        ...formData,
        category: isNewCategory && newCategory.trim() ? newCategory.trim() : formData.category
      };

      if (editingTemplate) {
        // Mise à jour
        const updated = await updateTemplate(editingTemplate.id, finalData, token);
        setTemplates(templates.map(t => t.id === updated.id ? updated : t));
      } else {
        // Création
        const created = await createTemplate(finalData, token);
        setTemplates([...templates, created]);
      }
      
      // Reset form
      setShowForm(false);
      setEditingTemplate(null);
      setFormData({
        name: '',
        category: '',
        description: '',
        display_order: 1,
        semester: 'S1',
        is_active: true
      });
      setNewCategory('');
      setIsNewCategory(false);
      setError(null);
      
      // Rafraîchir les catégories pour inclure la nouvelle
      const allTemplates = await listTemplates({ skip: 0, limit: 200 }, token);
      setTemplates(allTemplates);
      const uniqueCategories = [...new Set(allTemplates.map(t => t.category))].sort();
      setCategories(uniqueCategories);
    } catch (err) {
      console.error('Erreur sauvegarde:', err);
      setError(err.message || 'Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (template) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      category: template.category,
      description: template.description,
      display_order: template.display_order,
      semester: template.semester,
      is_active: template.is_active
    });
    setIsNewCategory(false);
    setNewCategory('');
    setShowForm(true);
    
    // Scroll vers le haut pour voir le formulaire
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  const handleDelete = async (templateId, templateName) => {
    setDeleteModal({ isOpen: true, templateId, templateName });
  };

  const confirmDelete = async () => {
    try {
      await deleteTemplate(deleteModal.templateId, token);
      // Rafraîchir la liste
      const updated = await listTemplates({ skip: 0, limit: 200 }, token);
      setTemplates(updated);
      
      // Mettre à jour les catégories
      const uniqueCategories = [...new Set(updated.map(t => t.category))].sort();
      setCategories(uniqueCategories);
      
      setError(null);
    } catch (err) {
      console.error('Erreur suppression:', err);
      setError('Erreur lors de la suppression');
    }
  };

  const handleDeleteCategory = (category) => {
    const templatesInCategory = templates.filter(t => t.category === category);
    setDeleteCategoryModal({ isOpen: true, category, count: templatesInCategory.length });
  };

  const confirmDeleteCategory = async () => {
    try {
      const templatesInCategory = templates.filter(t => t.category === deleteCategoryModal.category);
      
      // Supprimer tous les templates de cette catégorie
      await Promise.all(
        templatesInCategory.map(template => deleteTemplate(template.id, token))
      );
      
      // Rafraîchir la liste
      const updated = await listTemplates({ skip: 0, limit: 200 }, token);
      setTemplates(updated);
      
      // Mettre à jour les catégories
      const uniqueCategories = [...new Set(updated.map(t => t.category))].sort();
      setCategories(uniqueCategories);
      
      // Reset le filtre si la catégorie supprimée était sélectionnée
      if (filterCategory === deleteCategoryModal.category) {
        setFilterCategory('all');
      }
      
      setError(null);
    } catch (err) {
      console.error('Erreur suppression catégorie:', err);
      setError('Erreur lors de la suppression de la catégorie');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingTemplate(null);
    setFormData({
      name: '',
      category: '',
      description: '',
      display_order: 1,
      semester: 'S1',
      is_active: true
    });
    setNewCategory('');
    setIsNewCategory(false);
  };

  const toggleCategory = (category) => {
    setCollapsedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  const toggleAllCategories = () => {
    if (collapsedCategories.size === 0) {
      // Tout replier
      setCollapsedCategories(new Set(categories));
    } else {
      // Tout déplier
      setCollapsedCategories(new Set());
    }
  };

  // Filtrer les templates
  const filteredTemplates = templates.filter(t => {
    if (filterCategory !== 'all' && t.category !== filterCategory) return false;
    if (filterSemester !== 'all' && t.semester !== filterSemester) return false;
    return true;
  });

  // Grouper par catégorie
  const groupedTemplates = filteredTemplates.reduce((acc, template) => {
    if (!acc[template.category]) {
      acc[template.category] = [];
    }
    acc[template.category].push(template);
    return acc;
  }, {});

  if (user?.role !== 'coordinatrice') {
    return (
      <div className="template-manager">
        <div className="error-banner">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          Accès refusé. Seule la coordinatrice peut gérer les templates de compétences.
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="template-manager loading">Chargement...</div>;
  }

  return (
    <div className="template-manager">
      <div className="template-header">
        <h2>
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '8px'}}>
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
          </svg>
          Gestion des Templates de Compétences
        </h2>
        <div className="header-actions">
          <button 
            className="btn-secondary btn-toggle-all"
            onClick={toggleAllCategories}
            title={collapsedCategories.size === 0 ? "Tout replier" : "Tout déplier"}
          >
            {collapsedCategories.size === 0 ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
                Tout replier
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
                Tout déplier
              </>
            )}
          </button>
          <button 
            className="btn-primary"
            onClick={() => {
              setShowForm(!showForm);
              if (!showForm) {
                // Scroll vers le haut quand on ouvre le formulaire
                setTimeout(() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }, 100);
              }
            }}
          >
          {showForm ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
              Annuler
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Nouveau Template
            </>
          )}
        </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Formulaire de création/édition */}
      {showForm && (
        <div className="template-form-card">
          <h3>
            {editingTemplate ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                Modifier le template
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '6px'}}>
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                Créer un template
              </>
            )}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Nom *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="Ex: Piloter un projet"
                />
              </div>
              <div className="form-group">
                <label>Catégorie *</label>
                <select
                  name="category"
                  value={isNewCategory ? '__new__' : formData.category}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setIsNewCategory(true);
                      setFormData({ ...formData, category: '' });
                    } else {
                      setIsNewCategory(false);
                      setNewCategory('');
                      handleInputChange(e);
                    }
                  }}
                  required={!isNewCategory}
                >
                  <option value="">-- Sélectionner --</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="__new__">➕ Nouvelle catégorie...</option>
                </select>
                
                {isNewCategory && (
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Entrez le nom de la nouvelle catégorie"
                    required
                    style={{ marginTop: '8px' }}
                  />
                )}
              </div>
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="3"
                placeholder="Décrivez cette compétence..."
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Ordre d'affichage</label>
                <input
                  type="number"
                  name="display_order"
                  value={formData.display_order}
                  onChange={handleInputChange}
                  min="1"
                />
              </div>
              <div className="form-group">
                <label>Semestre</label>
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={handleInputChange}
                >
                  <option value="S1">S1</option>
                  <option value="S2">S2</option>
                  <option value="S3">S3</option>
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                  />
                  Actif
                </label>
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={handleCancel}>
                Annuler
              </button>
              <button type="submit" className="btn-primary">
                {editingTemplate ? 'Enregistrer' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filtres */}
      <div className="filters-bar">
        <div className="filter-group">
          <label>Catégorie:</label>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="all">Toutes</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Semestre:</label>
          <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)}>
            <option value="all">Tous</option>
            <option value="S1">S1</option>
            <option value="S2">S2</option>
            <option value="S3">S3</option>
          </select>
        </div>
        <div className="stats">
          <span>{filteredTemplates.length} template(s)</span>
        </div>
      </div>

      {/* Liste des templates groupés par catégorie */}
      <div className="templates-list">
        {Object.keys(groupedTemplates).length === 0 ? (
          <div className="empty-state">Aucun template trouvé</div>
        ) : (
          Object.entries(groupedTemplates).map(([category, categoryTemplates]) => (
            <div key={category} className="category-section">
              <div className="category-header">
                <div className="category-title-group">
                  <button 
                    className="btn-toggle-category"
                    onClick={() => toggleCategory(category)}
                    title={collapsedCategories.has(category) ? "Afficher" : "Masquer"}
                  >
                    {collapsedCategories.has(category) ? (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    )}
                  </button>
                  <h3 className="category-title">{category}</h3>
                </div>
                <div className="category-actions">
                  <span className="category-badge">{categoryTemplates.length}</span>
                  <button 
                  className="btn-icon btn-delete-category"
                  onClick={() => handleDeleteCategory(category)}
                  title={`Supprimer la catégorie "${category}" et tous ses templates`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
                </div>
              </div>
              {!collapsedCategories.has(category) && (
                <div className="templates-grid">
                  {categoryTemplates
                    .sort((a, b) => a.display_order - b.display_order)
                    .map(template => (
                      <div 
                        key={template.id} 
                        className={`template-card ${!template.is_active ? 'inactive' : ''}`}
                      >
                        <div className="template-header">
                          <h4>{template.name}</h4>
                          <span className="semester-badge">{template.semester}</span>
                        </div>
                      <p className="template-description">{template.description}</p>
                      <div className="template-footer">
                        <span className="order-badge">#{template.display_order}</span>
                        <div className="template-actions">
                          <button 
                            className="btn-icon btn-edit"
                            onClick={() => handleEdit(template)}
                            title="Modifier"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                          </button>
                          <button 
                            className="btn-icon btn-delete"
                            onClick={() => handleDelete(template.id, template.name)}
                            title="Désactiver"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"></polyline>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                          </button>
                        </div>
                      </div>
                      {!template.is_active && (
                        <div className="inactive-badge">Désactivé</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modal de confirmation de suppression de template */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, templateId: null, templateName: '' })}
        onConfirm={confirmDelete}
        title="Désactiver ce template ?"
        message={`Êtes-vous sûr de vouloir désactiver le template "${deleteModal.templateName}" ? Il ne sera plus visible mais restera dans la base de données.`}
        confirmText="Désactiver"
        cancelText="Annuler"
        confirmStyle="danger"
      />

      {/* Modal de confirmation de suppression de catégorie */}
      <ConfirmModal
        isOpen={deleteCategoryModal.isOpen}
        onClose={() => setDeleteCategoryModal({ isOpen: false, category: '', count: 0 })}
        onConfirm={confirmDeleteCategory}
        title="Supprimer cette catégorie ?"
        message={`Êtes-vous sûr de vouloir supprimer la catégorie "${deleteCategoryModal.category}" ? Cela désactivera ${deleteCategoryModal.count} template(s). Cette action est irréversible.`}
        confirmText="Supprimer tout"
        cancelText="Annuler"
        confirmStyle="danger"
      />
    </div>
  );
};

export default TemplateManager;
