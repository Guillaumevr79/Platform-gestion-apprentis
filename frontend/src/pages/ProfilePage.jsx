import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import '../styles/profile-page.css';

const ROLE_LABELS = {
  apprenti: 'Apprenant',
  coordinatrice: 'Coordinatrice',
  tuteur_pedagogique: 'Tuteur pédagogique',
  maitre_apprentissage: "Maître d'apprentissage",
  rh_entreprise: 'RH entreprise',
  intervenant: 'Intervenant',
};

const EMPTY_VALUE = 'Non renseigné';

const formatDate = (value, withTime = false) => {
  if (!value) return EMPTY_VALUE;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return EMPTY_VALUE;
  const date = parsed.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
  if (!withTime) return date;
  const time = parsed.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${date} à ${time}`;
};

const buildInitialForm = (user) => ({
  full_name: user?.full_name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || '',
  phone: user?.phone || '',
  email: user?.email || '',
  civility: user?.civility || 'M',
  birthDate: user?.birthDate || '',
  nationality: user?.nationality || 'Française',
  address: user?.address || '',
  city: user?.city || '',
  postalCode: user?.postalCode || '',
  socialSecurityNumber: user?.socialSecurityNumber || '',
});

const initialsFrom = (user) => {
  if (!user) return '?';
  if (user.full_name) {
    const parts = user.full_name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (user.first_name && user.last_name) {
    return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
  }
  if (user.email) return user.email.slice(0, 2).toUpperCase();
  return '?';
};

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState(() => buildInitialForm(user));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [messageType, setMessageType] = useState(null);
  const [cvFile, setCvFile] = useState(null);
  const cvFileInputRef = useRef(null);

  useEffect(() => {
    setForm(buildInitialForm(user));
  }, [user]);

  if (!user) {
    return (
      <section className="profile-card" style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Chargement du profil...</p>
      </section>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const closeEditor = () => {
    setIsEditing(false);
    setError(null);
    setForm(buildInitialForm(user));
  };

  const handleCVUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Veuillez sélectionner un fichier PDF');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Le fichier doit faire moins de 5 MB');
        return;
      }
      setCvFile(file);
      setMessage('CV sélectionné avec succès');
      setMessageType('success');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      if (!form.full_name.trim()) {
        throw new Error('Le nom complet est requis');
      }

      await updateProfile({
        full_name: form.full_name.trim() || null,
        phone: form.phone.trim() || null,
        civility: form.civility || null,
        birthDate: form.birthDate || null,
        nationality: form.nationality || null,
        address: form.address || null,
        city: form.city || null,
        postalCode: form.postalCode || null,
        socialSecurityNumber: form.socialSecurityNumber || null,
      });

      setMessage('Votre profil a été mis à jour avec succès.');
      setMessageType('success');
      setIsEditing(false);
    } catch (err) {
      setError(err.message || "Une erreur s'est produite");
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  const personalInfo = [
    { label: 'Civilité', value: user?.civility || EMPTY_VALUE },
    { label: 'Prénom Nom', value: `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || EMPTY_VALUE },
    { label: 'Email', value: user?.email || EMPTY_VALUE },
    { label: 'Téléphone', value: user?.phone || EMPTY_VALUE },
    { label: 'Date de naissance', value: user?.birthDate ? formatDate(user.birthDate) : EMPTY_VALUE },
    { label: 'Nationalité', value: user?.nationality || EMPTY_VALUE },
    { label: 'Adresse', value: user?.address || EMPTY_VALUE },
    { label: 'Ville', value: user?.city || EMPTY_VALUE },
    { label: 'Code postal', value: user?.postalCode || EMPTY_VALUE },
    { label: 'Numéro SS', value: user?.socialSecurityNumber || EMPTY_VALUE },
    { label: 'Rôle', value: ROLE_LABELS[user?.role] || user?.role || EMPTY_VALUE },
    { label: 'Inscription', value: formatDate(user?.created_at, true) || EMPTY_VALUE },
  ];

  return (
    <div className="profile-page">
      {/* Hero Section */}
      <section className="profile-hero">
        <div className="hero-content">
          <div className="hero-left">
            <div className="profile-avatar">{initialsFrom(user)}</div>
            <div className="hero-info">
              <p className="hero-subtitle">Mon profil</p>
              <h1 className="hero-title">
                {user.full_name || user.first_name || user.email}
              </h1>
              <p className="hero-role">
                {ROLE_LABELS[user.role] || user.role}
              </p>
            </div>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              onClick={() => (isEditing ? closeEditor() : setIsEditing(true))}
              className={`btn-primary ${isEditing ? 'btn-secondary' : ''}`}
            >
              {isEditing ? '✕ Fermer' : '✏️ Modifier mon profil'}
            </button>
            {user.last_login_at && (
              <p className="last-login">
                Dernière connexion: {formatDate(user.last_login_at, true)}
              </p>
            )}
          </div>
        </div>

        {/* Status Badge */}
        <div className={`status-badge ${user.is_temp_password ? 'warning' : 'success'}`}>
          <p className="status-title">
            {user.is_temp_password ? '🔔 Action requise' : '✓ Compte actif'}
          </p>
          <p className="status-desc">
            {user.is_temp_password
              ? 'Votre mot de passe est temporaire. Veuillez le modifier.'
              : 'Votre compte est opérationnel.'}
          </p>
        </div>

        {/* Tabs Navigation */}
        <nav className="profile-tabs">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          >
            👤 Profil
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`}
          >
            📄 Documents
          </button>
        </nav>
      </section>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="profile-content">
          {/* Left Column: Information Display */}
          <section className="profile-card">
            <div className="card-header">
              <p className="card-subtitle">Informations</p>
              <h2 className="card-title">Identité</h2>
            </div>
            <div className="info-grid">
              {personalInfo.map((item) => (
                <div key={item.label} className="info-item">
                  <p className="info-label">{item.label}</p>
                  <p className="info-value">{item.value}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Right Column: Edit Form */}
          <section className="profile-card">
            <div className="card-header">
              <p className="card-subtitle">Édition</p>
              <h2 className="card-title">Mes informations</h2>
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit} className="edit-form">
                <div className="form-row">
                  <label className="form-group">
                    <span className="form-label">Civilité</span>
                    <select
                      name="civility"
                      value={form.civility}
                      onChange={handleChange}
                      disabled={saving}
                      className="form-input"
                    >
                      <option value="M">Monsieur</option>
                      <option value="Mme">Madame</option>
                      <option value="Mlle">Mademoiselle</option>
                    </select>
                  </label>

                  <label className="form-group">
                    <span className="form-label">Nom complet *</span>
                    <input
                      type="text"
                      name="full_name"
                      value={form.full_name}
                      onChange={handleChange}
                      placeholder="Jean Dupont"
                      disabled={saving}
                      className="form-input"
                      required
                    />
                  </label>
                </div>

                <div className="form-row">
                  <label className="form-group">
                    <span className="form-label">Téléphone</span>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+33 6 12 34 56 78"
                      disabled={saving}
                      className="form-input"
                    />
                  </label>

                  <label className="form-group">
                    <span className="form-label">Date de naissance</span>
                    <input
                      type="date"
                      name="birthDate"
                      value={form.birthDate}
                      onChange={handleChange}
                      disabled={saving}
                      className="form-input"
                    />
                  </label>
                </div>

                <div className="form-row">
                  <label className="form-group">
                    <span className="form-label">Nationalité</span>
                    <input
                      type="text"
                      name="nationality"
                      value={form.nationality}
                      onChange={handleChange}
                      placeholder="Française"
                      disabled={saving}
                      className="form-input"
                    />
                  </label>

                  <label className="form-group">
                    <span className="form-label">Adresse</span>
                    <input
                      type="text"
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="123 Rue de la Paix"
                      disabled={saving}
                      className="form-input"
                    />
                  </label>
                </div>

                <div className="form-row">
                  <label className="form-group">
                    <span className="form-label">Ville</span>
                    <input
                      type="text"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      placeholder="Paris"
                      disabled={saving}
                      className="form-input"
                    />
                  </label>

                  <label className="form-group">
                    <span className="form-label">Code postal</span>
                    <input
                      type="text"
                      name="postalCode"
                      value={form.postalCode}
                      onChange={handleChange}
                      placeholder="75001"
                      disabled={saving}
                      className="form-input"
                    />
                  </label>
                </div>

                <label className="form-group full-width">
                  <span className="form-label">Numéro de sécurité sociale</span>
                  <input
                    type="text"
                    name="socialSecurityNumber"
                    value={form.socialSecurityNumber}
                    onChange={handleChange}
                    placeholder="1 23 45 678 901 234"
                    disabled={saving}
                    className="form-input"
                  />
                </label>

                {error && (
                  <div className="alert alert-error">✗ {error}</div>
                )}

                <div className="form-actions">
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary"
                  >
                    {saving ? '⏳ Enregistrement...' : '💾 Enregistrer'}
                  </button>
                  <button
                    type="button"
                    onClick={closeEditor}
                    disabled={saving}
                    className="btn-secondary"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <div className="form-display">
                <div className="form-item">
                  <p className="form-label">Nom complet</p>
                  <p className="form-value">
                    {user.full_name || `${user.first_name} ${user.last_name}`.trim() || EMPTY_VALUE}
                  </p>
                </div>
                <div className="form-item">
                  <p className="form-label">Téléphone</p>
                  <p className="form-value">{user.phone || EMPTY_VALUE}</p>
                </div>
                {message && messageType === 'success' && (
                  <div className="alert alert-success">✓ {message}</div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <div className="documents-section">
          <section className="profile-card">
            <div className="card-header">
              <p className="card-subtitle">Documents</p>
              <h2 className="card-title">Vos documents</h2>
            </div>

            <div className="document-grid">
              {/* CV Section */}
              <div className="document-card cv-card">
                <div className="document-icon">📄</div>
                <h3>CV PDF</h3>
                <p className="document-desc">Téléchargez ou mettez à jour votre CV</p>
                
                {cvFile ? (
                  <div className="cv-selected">
                    <p className="cv-filename">✓ {cvFile.name}</p>
                    <p className="cv-size">({(cvFile.size / 1024).toFixed(2)} KB)</p>
                  </div>
                ) : (
                  <p className="no-file">Aucun CV uploadé</p>
                )}

                <div className="document-actions">
                  <button
                    type="button"
                    onClick={() => cvFileInputRef.current?.click()}
                    className="btn-upload"
                  >
                    📥 Importer CV
                  </button>
                  <button
                    type="button"
                    className="btn-download"
                    disabled={!cvFile}
                  >
                    ⬇️ Télécharger
                  </button>
                </div>

                <input
                  ref={cvFileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handleCVUpload}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Shared Documents */}
              <div className="document-card">
                <div className="document-icon">📋</div>
                <h3>Documents partagés</h3>
                <p className="document-desc">Documents partagés par votre institution</p>
                <div style={{ textAlign: 'center', padding: '1.5rem', color: '#999' }}>
                  <p>Aucun document partagé pour le moment</p>
                </div>
              </div>
            </div>

            {message && messageType === 'success' && (
              <div className="alert alert-success">✓ {message}</div>
            )}
            {error && (
              <div className="alert alert-error">✗ {error}</div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
