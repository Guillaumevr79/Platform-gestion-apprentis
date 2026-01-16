import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Link2, Check, X, Home, Users, Settings, FileText } from 'react-feather';
import { useAuth } from '../hooks/useAuth';

const AdminDashboard = () => {
  // Établissements
  const [etablissements, setEtablissements] = useState([]);
  const [showCreateEtablissement, setShowCreateEtablissement] = useState(false);
  const [newEtablissement, setNewEtablissement] = useState({
    name: '',
    address: '',
    city: '',
    postal_code: '',
    phone: '',
    email: ''
  });
  const [selectedEtablissement, setSelectedEtablissement] = useState(null);
  const [isEditingEtablissement, setIsEditingEtablissement] = useState(false);

  // Coordinatrices
  const [coordinatrices, setCoordinatrices] = useState([]);
  const [showCreateCoordinatrice, setShowCreateCoordinatrice] = useState(false);
  const [newCoordinatrice, setNewCoordinatrice] = useState({
    email: '',
    first_name: '',
    last_name: '',
    etablissement_id: null
  });
  const [selectedCoordinatrice, setSelectedCoordinatrice] = useState(null);
  const [isEditingCoordinatrice, setIsEditingCoordinatrice] = useState(false);

  // UI
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('etablissements');

  const { token } = useAuth();

  // ========== Fetch Data ==========
  useEffect(() => {
    const loadData = async () => {
      if (!token) {
        setError('Authentification requise');
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        await Promise.all([
          fetchEtablissements(),
          fetchCoordinatrices()
        ]);
      } catch (err) {
        console.error('Erreur lors du chargement:', err);
        setError('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [token]);

  // Recharger les coordinatrices chaque fois que l'onglet devient actif
  useEffect(() => {
    if (activeTab === 'coordinatrices' && token) {
      fetchCoordinatrices();
    }
  }, [activeTab, token]);

  // Auto-dismiss les messages d'erreur et de succès après 4 secondes
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError('');
        setSuccess('');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  const fetchEtablissements = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/etablissements', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setEtablissements(data);
      } else {
        console.error('Erreur:', response.status);
      }
    } catch (err) {
      console.error('Erreur établissements:', err);
    }
  };

  const fetchCoordinatrices = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/users?role=COORDINATRICE', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCoordinatrices(data);
      } else {
        console.error('Erreur:', response.status);
      }
    } catch (err) {
      console.error('Erreur coordinatrices:', err);
    }
  };

  // ========== Établissements ==========
  const handleCreateEtablissement = async () => {
    if (!newEtablissement.name.trim()) {
      setError('Le nom de l\'établissement est requis');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/etablissements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newEtablissement)
      });

      if (response.ok) {
        setSuccess('Établissement créé');
        setNewEtablissement({
          name: '',
          address: '',
          city: '',
          postal_code: '',
          phone: '',
          email: ''
        });
        setShowCreateEtablissement(false);
        fetchEtablissements();
      } else {
        const data = await response.json();
        setError(data.detail || 'Erreur lors de la création');
      }
    } catch (err) {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEtablissement = async (id) => {
    if (!window.confirm('Êtes-vous sûr?')) return;

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/api/etablissements/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccess('Établissement supprimé');
        fetchEtablissements();
      } else {
        setError('Erreur lors de la suppression');
      }
    } catch (err) {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  // ========== Coordinatrices ==========
  const handleCreateCoordinatrice = async () => {
    if (!newCoordinatrice.email.trim() || !newCoordinatrice.first_name.trim()) {
      setError('Email et prénom requis');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/coordinatrices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newCoordinatrice)
      });

      if (response.ok) {
        setSuccess('Coordinatrice créée');
        setNewCoordinatrice({
          email: '',
          first_name: '',
          last_name: '',
          etablissement_id: null
        });
        setShowCreateCoordinatrice(false);
        fetchCoordinatrices();
      } else {
        const data = await response.json();
        setError(data.detail || 'Erreur lors de la création');
      }
    } catch (err) {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCoordinatrice = (coord) => {
    setSelectedCoordinatrice(coord);
    setNewCoordinatrice({
      email: coord.email,
      first_name: coord.first_name,
      last_name: coord.last_name,
      etablissement_id: coord.etablissement_id
    });
    setIsEditingCoordinatrice(true);
    setShowCreateCoordinatrice(false);
  };

  const handleAssignEtablissement = async () => {
    if (!newCoordinatrice.etablissement_id || !selectedCoordinatrice) {
      setError('Établissement requis');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `http://localhost:8000/api/coordinatrices/${selectedCoordinatrice.id}/etablissement?etablissement_id=${newCoordinatrice.etablissement_id}`,
        {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      );

      if (response.ok) {
        setSuccess('Établissement assigné');
        setSelectedCoordinatrice(null);
        setNewCoordinatrice({
          email: '',
          first_name: '',
          last_name: '',
          etablissement_id: null
        });
        setIsEditingCoordinatrice(false);
        fetchCoordinatrices();
      } else {
        const data = await response.json();
        setError(data.detail || 'Erreur lors de l\'assignation');
      }
    } catch (err) {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setNewCoordinatrice({
      email: '',
      first_name: '',
      last_name: '',
      etablissement_id: null
    });
    setSelectedCoordinatrice(null);
    setIsEditingCoordinatrice(false);
    setShowCreateCoordinatrice(false);
  };

  // ========== Styles ==========
  const styles = {
    container: {
      width: '100%',
      height: '100vh',
      padding: '20px',
      fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
      overflow: 'auto',
      boxSizing: 'border-box',
      backgroundColor: '#fff'
    },
    contentWrapper: {
      maxWidth: '1400px',
      margin: '0 auto'
    },
    header: {
      marginBottom: '30px'
    },
    title: {
      fontSize: '28px',
      fontWeight: 'bold',
      color: '#1a1a1a',
      marginBottom: '10px'
    },
    subtitle: {
      fontSize: '14px',
      color: '#666',
      marginBottom: '20px'
    },
    tabs: {
      display: 'flex',
      gap: '10px',
      marginBottom: '30px',
      borderBottom: '2px solid #e0e0e0',
      paddingBottom: '10px'
    },
    tab: {
      padding: '10px 20px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '500',
      color: '#666',
      transition: 'all 0.3s',
      borderBottom: '3px solid transparent',
      marginBottom: '-13px'
    },
    tabActive: {
      color: '#2196F3',
      borderBottomColor: '#2196F3'
    },
    card: {
      backgroundColor: '#f9f9f9',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '20px',
      marginBottom: '20px'
    },
    cardTitle: {
      fontSize: '16px',
      fontWeight: '600',
      marginBottom: '15px',
      color: '#1a1a1a'
    },
    form: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '15px',
      marginBottom: '15px'
    },
    formFull: {
      gridColumn: '1 / -1'
    },
    input: {
      padding: '10px 12px',
      border: '1px solid #ddd',
      borderRadius: '4px',
      fontSize: '13px',
      fontFamily: 'inherit',
      boxSizing: 'border-box'
    },
    select: {
      padding: '10px 12px',
      border: '1px solid #ddd',
      borderRadius: '4px',
      fontSize: '13px',
      fontFamily: 'inherit',
      backgroundColor: 'white',
      boxSizing: 'border-box'
    },
    button: {
      padding: '10px 20px',
      border: 'none',
      borderRadius: '4px',
      fontSize: '13px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s'
    },
    buttonPrimary: {
      backgroundColor: '#2196F3',
      color: 'white'
    },
    buttonSecondary: {
      backgroundColor: '#666',
      color: 'white'
    },
    buttonDanger: {
      backgroundColor: '#f44336',
      color: 'white'
    },
    buttonSuccess: {
      backgroundColor: '#4CAF50',
      color: 'white'
    },
    alert: {
      padding: '12px 15px',
      borderRadius: '4px',
      marginBottom: '20px',
      fontSize: '13px'
    },
    alertError: {
      backgroundColor: '#ffebee',
      color: '#c62828',
      border: '1px solid #ef5350'
    },
    alertSuccess: {
      backgroundColor: '#e8f5e9',
      color: '#2e7d32',
      border: '1px solid #66bb6a'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      marginTop: '15px'
    },
    tableHeader: {
      backgroundColor: '#f5f5f5',
      borderBottom: '2px solid #ddd',
      padding: '12px',
      textAlign: 'left',
      fontWeight: '600',
      fontSize: '13px',
      color: '#1a1a1a'
    },
    tableCell: {
      padding: '12px',
      borderBottom: '1px solid #eee',
      fontSize: '13px'
    },
    tableActions: {
      display: 'flex',
      gap: '8px'
    },
    actionButton: {
      padding: '6px 10px',
      border: 'none',
      borderRadius: '3px',
      cursor: 'pointer',
      fontSize: '12px',
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
      transition: 'all 0.2s'
    },
    badge: {
      display: 'inline-block',
      padding: '4px 8px',
      borderRadius: '3px',
      fontSize: '12px',
      fontWeight: '500'
    },
    badgeSuccess: {
      backgroundColor: '#e8f5e9',
      color: '#2e7d32'
    },
    badgeDanger: {
      backgroundColor: '#ffebee',
      color: '#c62828'
    },
    twoColumnLayout: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '20px',
      height: 'calc(100vh - 300px)'
    },
    coordListContainer: {
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#f9f9f9',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      overflow: 'hidden'
    },
    coordListHeader: {
      padding: '15px',
      borderBottom: '2px solid #ddd',
      backgroundColor: '#f5f5f5',
      fontWeight: '600',
      fontSize: '14px',
      color: '#1a1a1a'
    },
    coordListScroll: {
      flex: 1,
      overflow: 'auto',
      padding: '10px'
    },
    coordListItem: {
      padding: '12px',
      marginBottom: '8px',
      backgroundColor: 'white',
      border: '1px solid #e0e0e0',
      borderRadius: '4px',
      cursor: 'pointer',
      transition: 'all 0.2s'
    },
    coordListItemSelected: {
      backgroundColor: '#e3f2fd',
      borderColor: '#2196F3',
      borderWidth: '2px'
    },
    coordListItemName: {
      fontWeight: '600',
      fontSize: '13px',
      color: '#1a1a1a',
      marginBottom: '3px'
    },
    coordListItemEmail: {
      fontSize: '12px',
      color: '#666',
      marginBottom: '3px'
    },
    coordListItemBadge: {
      display: 'inline-block',
      fontSize: '11px',
      padding: '2px 6px',
      borderRadius: '3px',
      marginTop: '5px'
    },
    formContainer: {
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#f9f9f9',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '20px'
    },
    loadingSpinner: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '200px',
      color: '#666',
      fontSize: '14px'
    }
  };

  if (loading && etablissements.length === 0 && coordinatrices.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.contentWrapper}>
          <div style={styles.loadingSpinner}>
            Chargement des données...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.contentWrapper}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ ...styles.title, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Settings size={32} /> Tableau de Bord Super Admin
          </div>
          <div style={styles.subtitle}>
            Gérez les établissements et les coordinatrices
          </div>
        </div>

        {/* Alertes */}
        {error && <div style={{ ...styles.alert, ...styles.alertError }}>{error}</div>}
        {success && <div style={{ ...styles.alert, ...styles.alertSuccess }}>{success}</div>}

        {/* Tabs */}
        <div style={styles.tabs}>
          <button
            style={{
              ...styles.tab,
              ...(activeTab === 'etablissements' ? styles.tabActive : {})
            }}
            onClick={() => setActiveTab('etablissements')}
          >
            <Home size={16} style={{ marginRight: '5px' }} /> Établissements ({etablissements.length})
          </button>
          <button
            style={{
              ...styles.tab,
              ...(activeTab === 'coordinatrices' ? styles.tabActive : {})
            }}
            onClick={() => setActiveTab('coordinatrices')}
          >
            <Users size={16} style={{ marginRight: '5px' }} /> Coordinatrices ({coordinatrices.length})
          </button>
        </div>

        {/* ===== ÉTABLISSEMENTS ===== */}
        {activeTab === 'etablissements' && (
          <div style={styles.twoColumnLayout}>
            {/* Left: Liste des Établissements */}
            <div style={styles.coordListContainer}>
              <div style={styles.coordListHeader}>
                <Home size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Établissements ({etablissements.length})
              </div>
              <div style={styles.coordListScroll}>
                {etablissements.length === 0 ? (
                  <p style={{ color: '#999', fontSize: '13px', padding: '15px' }}>
                    Aucun établissement créé
                  </p>
                ) : (
                  etablissements.map((etab) => (
                    <div
                      key={etab.id}
                      style={{
                        ...styles.coordListItem,
                        ...(selectedEtablissement?.id === etab.id ? styles.coordListItemSelected : {})
                      }}
                      onClick={() => {
                        setSelectedEtablissement(etab);
                        setNewEtablissement({
                          name: etab.name,
                          city: etab.city || '',
                          postal_code: etab.postal_code || '',
                          phone: etab.phone || '',
                          email: etab.email || ''
                        });
                        setIsEditingEtablissement(true);
                        setShowCreateEtablissement(false);
                      }}
                    >
                      <div style={styles.coordListItemName}>
                        {etab.name}
                      </div>
                      <div style={styles.coordListItemEmail}>
                        {etab.city}
                      </div>
                      <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                        {etab.email}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Formulaire */}
            <div style={styles.formContainer}>
              <div style={{ ...styles.cardTitle, marginTop: 0 }}>
                {isEditingEtablissement ? (
                  <>
                    <Edit2 size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Détails Établissement
                  </>
                ) : (
                  <>
                    <Plus size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Ajouter un Établissement
                  </>
                )}
              </div>

              {!showCreateEtablissement && !isEditingEtablissement ? (
                <button
                  style={{ ...styles.button, ...styles.buttonPrimary, width: '100%' }}
                  onClick={() => setShowCreateEtablissement(true)}
                >
                  <Plus size={16} style={{ marginRight: '5px' }} /> Nouvel Établissement
                </button>
              ) : (
                <>
                  <div style={styles.form}>
                    <input
                      style={styles.input}
                      type="text"
                      placeholder="Nom *"
                      value={newEtablissement.name}
                      onChange={(e) => setNewEtablissement({ ...newEtablissement, name: e.target.value })}
                    />
                    <input
                      style={styles.input}
                      type="text"
                      placeholder="Ville"
                      value={newEtablissement.city}
                      onChange={(e) => setNewEtablissement({ ...newEtablissement, city: e.target.value })}
                    />
                    <input
                      style={styles.input}
                      type="text"
                      placeholder="Code postal"
                      value={newEtablissement.postal_code}
                      onChange={(e) => setNewEtablissement({ ...newEtablissement, postal_code: e.target.value })}
                    />
                    <input
                      style={styles.input}
                      type="tel"
                      placeholder="Téléphone"
                      value={newEtablissement.phone}
                      onChange={(e) => setNewEtablissement({ ...newEtablissement, phone: e.target.value })}
                    />
                    <input
                      style={styles.input}
                      type="email"
                      placeholder="Email"
                      value={newEtablissement.email}
                      onChange={(e) => setNewEtablissement({ ...newEtablissement, email: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      style={{ ...styles.button, ...styles.buttonSuccess }}
                      onClick={handleCreateEtablissement}
                      disabled={loading}
                    >
                      <Check size={16} style={{ marginRight: '5px' }} /> {isEditingEtablissement ? 'Fermer' : 'Créer'}
                    </button>
                    <button
                      style={{ ...styles.button, ...styles.buttonSecondary }}
                      onClick={() => {
                        setShowCreateEtablissement(false);
                        setIsEditingEtablissement(false);
                        setSelectedEtablissement(null);
                        setNewEtablissement({
                          name: '',
                          city: '',
                          postal_code: '',
                          phone: '',
                          email: ''
                        });
                      }}
                    >
                      Annuler
                    </button>
                    {selectedEtablissement && (
                      <button
                        style={{ ...styles.button, ...styles.buttonDanger }}
                        onClick={() => handleDeleteEtablissement(selectedEtablissement.id)}
                      >
                        <Trash2 size={16} style={{ marginRight: '5px' }} /> Supprimer
                      </button>
                    )}
                  </div>
                </>
              )}

              {selectedEtablissement && (
                <div style={{
                  marginTop: '15px',
                  padding: '10px',
                  backgroundColor: '#e3f2fd',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#1565c0'
                }}>
                  <strong>Sélectionné:</strong> {selectedEtablissement.name}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== COORDINATRICES - TWO COLUMN LAYOUT ===== */}
        {activeTab === 'coordinatrices' && (
          <div style={styles.twoColumnLayout}>
            {/* Left: Liste des Coordinatrices */}
            <div style={styles.coordListContainer}>
              <div style={styles.coordListHeader}>
                <Users size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Coordinatrices ({coordinatrices.length})
              </div>
              <div style={styles.coordListScroll}>
                {coordinatrices.length === 0 ? (
                  <p style={{ color: '#999', fontSize: '13px', padding: '15px' }}>
                    Aucune coordinatrice créée
                  </p>
                ) : (
                  coordinatrices.map((coord) => (
                    <div
                      key={coord.id}
                      style={{
                        ...styles.coordListItem,
                        ...(selectedCoordinatrice?.id === coord.id ? styles.coordListItemSelected : {})
                      }}
                      onClick={() => handleSelectCoordinatrice(coord)}
                    >
                      <div style={styles.coordListItemName}>
                        {coord.first_name} {coord.last_name}
                      </div>
                      <div style={styles.coordListItemEmail}>
                        {coord.email}
                      </div>
                      <div>
                        {coord.etablissement_id ? (
                          <span style={{ ...styles.coordListItemBadge, ...styles.badgeSuccess }}>
                            <Check size={12} style={{ marginRight: '3px', verticalAlign: 'middle' }} /> {etablissements.find(e => e.id === coord.etablissement_id)?.name || 'Assignée'}
                          </span>
                        ) : (
                          <span style={{ ...styles.coordListItemBadge, ...styles.badgeDanger }}>
                            <X size={12} style={{ marginRight: '3px', verticalAlign: 'middle' }} /> Non assignée
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right: Formulaire */}
            <div style={styles.formContainer}>
              <div style={{ ...styles.cardTitle, marginTop: 0 }}>
                {isEditingCoordinatrice ? (
                  <>
                    <Edit2 size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Modifier Coordinatrice
                  </>
                ) : (
                  <>
                    <Plus size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Ajouter une Coordinatrice
                  </>
                )}
              </div>

              <div style={{ ...styles.form, marginBottom: '15px' }}>
                <input
                  style={styles.input}
                  type="email"
                  placeholder="Email *"
                  value={newCoordinatrice.email}
                  onChange={(e) => setNewCoordinatrice({ ...newCoordinatrice, email: e.target.value })}
                  disabled={isEditingCoordinatrice}
                />
                <input
                  style={styles.input}
                  type="text"
                  placeholder="Prénom *"
                  value={newCoordinatrice.first_name}
                  onChange={(e) => setNewCoordinatrice({ ...newCoordinatrice, first_name: e.target.value })}
                />
                <input
                  style={styles.input}
                  type="text"
                  placeholder="Nom"
                  value={newCoordinatrice.last_name}
                  onChange={(e) => setNewCoordinatrice({ ...newCoordinatrice, last_name: e.target.value })}
                />
                <select
                  style={styles.select}
                  value={newCoordinatrice.etablissement_id || ''}
                  onChange={(e) => setNewCoordinatrice({ ...newCoordinatrice, etablissement_id: e.target.value ? parseInt(e.target.value) : null })}
                >
                  <option value="">-- Établissement --</option>
                  {etablissements.map((etab) => (
                    <option key={etab.id} value={etab.id}>{etab.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {isEditingCoordinatrice ? (
                  <>
                    <button
                      style={{ ...styles.button, ...styles.buttonSuccess, flex: 1 }}
                      onClick={handleAssignEtablissement}
                      disabled={loading}
                    >
                      <Check size={16} style={{ marginRight: '5px' }} /> Assigner
                    </button>
                    <button
                      style={{ ...styles.button, ...styles.buttonSecondary, flex: 1 }}
                      onClick={clearForm}
                    >
                      Annuler
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
                      onClick={handleCreateCoordinatrice}
                      disabled={loading}
                    >
                      <Plus size={16} style={{ marginRight: '5px' }} /> Créer
                    </button>
                    {showCreateCoordinatrice && (
                      <button
                        style={{ ...styles.button, ...styles.buttonSecondary, flex: 1 }}
                        onClick={clearForm}
                      >
                        Annuler
                      </button>
                    )}
                  </>
                )}
              </div>

              {selectedCoordinatrice && (
                <div style={{
                  marginTop: '15px',
                  padding: '10px',
                  backgroundColor: '#e3f2fd',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#1565c0'
                }}>
                  <strong>Sélectionnée:</strong> {selectedCoordinatrice.first_name} {selectedCoordinatrice.last_name}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
