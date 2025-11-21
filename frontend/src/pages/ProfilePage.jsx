import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { getApprentiResponsables } from "../api/relations.js";
import "../styles/profile-page.css";

const ROLE_LABELS = {
  apprenti: "Apprenant",
  coordinatrice: "Coordinatrice",
  tuteur_pedagogique: "Tuteur pedagogique",
  maitre_apprentissage: "Maitre d'apprentissage",
  rh_entreprise: "RH entreprise",
  intervenant: "Intervenant",
};

const EMPTY_VALUE = "Non renseigne";

const formatDate = (value, withTime = false) => {
  if (!value) return EMPTY_VALUE;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return EMPTY_VALUE;
  const date = parsed.toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  if (!withTime) return date;
  const time = parsed.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} • ${time}`;
};

const buildInitialForm = (user) => ({
  full_name: user?.full_name || `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || "",
  phone: user?.phone || "",
  email: user?.email || "",
  civility: user?.civility || "M",
  birthDate: user?.birthDate || "",
  nationality: user?.nationality || "Francaise",
  address: user?.address || "",
  city: user?.city || "",
  postalCode: user?.postalCode || "",
  socialSecurityNumber: user?.socialSecurityNumber || "",
});

export function ProfilePage() {
  const { user, updateProfile, token } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [form, setForm] = useState(() => buildInitialForm(user));
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [cvFile, setCvFile] = useState(null);
  const cvInputRef = useRef(null);
  const [responsables, setResponsables] = useState([]);

  useEffect(() => {
    setForm(buildInitialForm(user));
  }, [user]);

  useEffect(() => {
    if (user?.role?.toLowerCase() === "apprenti" && user?.id && token) {
      getApprentiResponsables(token, user.id)
        .then((data) => setResponsables(data || []))
        .catch((err) => console.warn("Could not load responsables:", err));
    }
  }, [user, token]);

  if (!user) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      if (!form.full_name.trim()) {
        throw new Error("Le nom complet est requis");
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
      setMessage("Profil mis a jour avec succes");
      setMessageType("success");
      setIsEditing(false);
    } catch (err) {
      setError(err.message || "Une erreur s'est produite");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  const handleCvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setMessageType("error");
      setMessage("Veuillez selectionner un fichier PDF");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessageType("error");
      setMessage("Le fichier doit faire moins de 5 MB");
      return;
    }
    setCvFile(file);
    setMessage("CV charge (non envoye)");
    setMessageType("success");
  };

  const personalInfo = [
    { label: "Civilite", value: user?.civility || EMPTY_VALUE },
    { label: "Prenom Nom", value: form.full_name || EMPTY_VALUE },
    { label: "Email", value: user?.email || EMPTY_VALUE },
    { label: "Telephone", value: user?.phone || EMPTY_VALUE },
    { label: "Adresse", value: user?.address || EMPTY_VALUE },
    { label: "Ville", value: user?.city || EMPTY_VALUE },
    { label: "Code postal", value: user?.postalCode || EMPTY_VALUE },
    { label: "Nationalite", value: user?.nationality || EMPTY_VALUE },
    { label: "Numero SS", value: user?.socialSecurityNumber || EMPTY_VALUE },
  ];

  const academicInfo = [
    { label: "Role", value: ROLE_LABELS[user?.role] || user?.role || EMPTY_VALUE },
    { label: "Derniere connexion", value: formatDate(user?.last_login, true) },
    { label: "Inscription", value: formatDate(user?.created_at, true) },
    { label: "Statut du compte", value: user?.is_temp_password ? "Mot de passe temporaire" : "Compte actif" },
  ];

  return (
    <div className="apprentice-profile-page">
      <div className="profile-header">
        <div className="back-link">
          <Link to="/learner">Retour</Link>
        </div>
        <div className="header-main">
          <div className="avatar-block">
            <div className="avatar-circle">
              <span>{(user?.first_name?.[0] || user?.email?.[0] || "A").toUpperCase()}</span>
            </div>
            <div className="header-info">
              <h1>{user?.full_name || `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email}</h1>
              <p>{ROLE_LABELS[user?.role] || user?.role}</p>
            </div>
          </div>
          <div className="header-photo">
            <div className="photo-placeholder">Photo profil</div>
            <button className="link-button" type="button">Modifier la photo</button>
          </div>
        </div>

        <div className="tabs">
          <button className={activeTab === "profile" ? "tab active" : "tab"} onClick={() => setActiveTab("profile")}>
            Profil
          </button>
          <button className={activeTab === "cv" ? "tab active" : "tab"} onClick={() => setActiveTab("cv")}>
            CV PDF
          </button>
          <button
            className={activeTab === "documents" ? "tab active" : "tab"}
            onClick={() => setActiveTab("documents")}
          >
            Documents partages
          </button>
        </div>
      </div>

      {message && (
        <div className={`banner ${messageType === "error" ? "error" : "success"}`}>
          {message}
        </div>
      )}

      {activeTab === "profile" && (
        <div className="profile-panels">
          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">Coordonnees et informations personnelles</div>
              <button className="icon-button" type="button" onClick={() => setIsEditing((v) => !v)}>
                {isEditing ? "Fermer" : "Modifier"}
              </button>
            </div>

            {isEditing ? (
              <form className="profile-form" onSubmit={handleSubmit}>
                <div className="form-grid">
                  <label className="form-field">
                    <span>Civilite</span>
                    <select name="civility" value={form.civility} onChange={handleChange} disabled={saving}>
                      <option value="M">Monsieur</option>
                      <option value="Mme">Madame</option>
                      <option value="Mlle">Mademoiselle</option>
                    </select>
                  </label>
                  <label className="form-field">
                    <span>Nom complet *</span>
                    <input name="full_name" value={form.full_name} onChange={handleChange} required disabled={saving} />
                  </label>
                  <label className="form-field">
                    <span>Telephone</span>
                    <input name="phone" value={form.phone} onChange={handleChange} disabled={saving} />
                  </label>
                  <label className="form-field">
                    <span>Date de naissance</span>
                    <input type="date" name="birthDate" value={form.birthDate} onChange={handleChange} disabled={saving} />
                  </label>
                  <label className="form-field">
                    <span>Nationalite</span>
                    <input name="nationality" value={form.nationality} onChange={handleChange} disabled={saving} />
                  </label>
                  <label className="form-field">
                    <span>Adresse</span>
                    <input name="address" value={form.address} onChange={handleChange} disabled={saving} />
                  </label>
                  <label className="form-field">
                    <span>Ville</span>
                    <input name="city" value={form.city} onChange={handleChange} disabled={saving} />
                  </label>
                  <label className="form-field">
                    <span>Code postal</span>
                    <input name="postalCode" value={form.postalCode} onChange={handleChange} disabled={saving} />
                  </label>
                  <label className="form-field full">
                    <span>Numero de securite sociale</span>
                    <input
                      name="socialSecurityNumber"
                      value={form.socialSecurityNumber}
                      onChange={handleChange}
                      disabled={saving}
                    />
                  </label>
                </div>
                {error && <div className="form-error">{error}</div>}
                <div className="form-actions">
                  <button className="btn primary" type="submit" disabled={saving}>
                    {saving ? "Enregistrement..." : "Enregistrer"}
                  </button>
                  <button className="btn ghost" type="button" onClick={() => setIsEditing(false)} disabled={saving}>
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <div className="info-grid">
                {personalInfo.map((item) => (
                  <div key={item.label} className="info-row">
                    <span className="info-label">{item.label}</span>
                    <span className="info-value">{item.value || EMPTY_VALUE}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">Situation academique</div>
              <span className="dot status" />
            </div>
            <div className="info-grid">
              {academicInfo.map((item) => (
                <div key={item.label} className="info-row">
                  <span className="info-label">{item.label}</span>
                  <span className="info-value">{item.value || EMPTY_VALUE}</span>
                </div>
              ))}
            </div>
          </div>

          {user?.role?.toLowerCase() === "apprenti" && (
            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">Mes responsables</div>
              </div>
              {responsables.length === 0 ? (
                <p className="muted">Aucun responsable assigné.</p>
              ) : (
                <div className="info-grid">
                  {responsables.map((resp) => {
                    const u = resp.user || resp;
                    const fullName = u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim();
                    return (
                      <div key={resp.relation_id || u.id} className="info-row">
                        <span className="info-label">{fullName}</span>
                        <span className="info-value">
                          {ROLE_LABELS[u.role] || u.role}
                          {u.email && ` • ${u.email}`}
                          {u.phone && ` • ${u.phone}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === "cv" && (
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">CV PDF</div>
          </div>
          <p className="muted">Importez votre CV au format PDF (5 MB max).</p>
          <div className="cv-upload">
            <div className="cv-box">
              <div className="cv-icon">PDF</div>
              <div>
                <p className="cv-title">Deposez votre CV ici</p>
                <p className="muted">Cliquez pour choisir un fichier</p>
              </div>
              <button className="btn primary" type="button" onClick={() => cvInputRef.current?.click()}>
                Importer
              </button>
              <input ref={cvInputRef} type="file" accept=".pdf" onChange={handleCvUpload} style={{ display: "none" }} />
            </div>
            {cvFile && (
              <div className="cv-preview">
                <div className="cv-name">{cvFile.name}</div>
                <div className="muted">Taille : {(cvFile.size / 1024).toFixed(1)} KB</div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "documents" && (
        <div className="panel">
          <div className="panel-header">
            <div className="panel-title">Documents partages</div>
          </div>
          <div className="empty-docs">
            <p className="muted">Aucun document partage pour le moment.</p>
          </div>
        </div>
      )}
    </div>
  );
}
