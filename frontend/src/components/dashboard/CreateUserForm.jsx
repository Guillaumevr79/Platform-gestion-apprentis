import React, { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { createUser } from "../../api/users";
import "./Dashboard.css";

const ROLES = [
  { value: "coordinatrice", label: "Coordinatrice" },
  { value: "tuteur_pedagogique", label: "Tuteur pédagogique" },
  { value: "maitre_apprentissage", label: "Maître d'apprentissage" },
  { value: "intervenant", label: "Intervenant" },
  { value: "rh_entreprise", label: "RH Entreprise" },
  { value: "apprenti", label: "Apprenti" },
];

export default function CreateUserForm({ onUserCreated }) {
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    role: "apprenti",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [tempPassword, setTempPassword] = useState(null);
  const [toast, setToast] = useState(null);
  const [copyStatus, setCopyStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setTempPassword(null);
    
    if (!token) {
      setError("Vous devez être connecté(e) pour créer un utilisateur.");
      return;
    }
    
    setLoading(true);
    try {
      const payload = {
        email: formData.email,
        first_name: formData.firstName,
        last_name: formData.lastName,
        role: formData.role,
      };
      const response = await createUser(token, payload);
      setSuccess("Utilisateur créé avec succès !");
      if (response.temporary_password) {
        setTempPassword(response.temporary_password);
      }
      // show a transient toast using the unified style
      setToast({ message: "Utilisateur créé — identifiants envoyés par email.", type: 'success' });
      setTimeout(() => setToast(null), 3000);
      setFormData({
        email: "",
        firstName: "",
        lastName: "",
        role: "apprenti",
      });
      if (onUserCreated) {
        onUserCreated();
      }
    } catch (err) {
      setError(err.message || "Erreur lors de la création de l'utilisateur.");
      setToast({ message: err.message || "Erreur lors de la création", type: 'error' });
      setTimeout(() => setToast(null), 3500);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [id]: value
    }));
  };

  return (
    <div style={{ padding: 0 }}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="email">Email</label>
          <input
            className="form-control"
            type="email"
            id="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="firstName">Prénom</label>
          <input
            className="form-control"
            type="text"
            id="firstName"
            value={formData.firstName}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="lastName">Nom</label>
          <input
            className="form-control"
            type="text"
            id="lastName"
            value={formData.lastName}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="role">Rôle</label>
          <select
            className="form-control"
            id="role"
            value={formData.role}
            onChange={handleChange}
            required
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.5rem' }}>
          <button className="btn" type="submit" disabled={loading} style={{ width: 'auto' }}>
            {loading ? "Création en cours..." : "Créer l'utilisateur"}
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && (
          <div className="alert alert-success">
            {success}
            {tempPassword && (
              <div style={{ marginTop: '0.5rem' }}>
                <strong>Mot de passe temporaire :</strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <code className="temporary-password">{tempPassword}</code>
                  <button
                    type="button"
                    className="btn small"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(tempPassword);
                        setCopyStatus('Copié');
                        setTimeout(() => setCopyStatus(null), 2000);
                      } catch (e) {
                        setCopyStatus('Erreur');
                        setTimeout(() => setCopyStatus(null), 2000);
                      }
                    }}
                    aria-label="Copier le mot de passe temporaire"
                    title="Copier"
                  >
                    {/* copy icon */}
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  </button>
                  {copyStatus && <span style={{ fontSize: '0.85rem', color: '#374151' }}>{copyStatus}</span>}
                </div>
                <p style={{ marginTop: '0.25rem' }}><small>Communiquez ce mot de passe à l'utilisateur de manière sécurisée.</small></p>
              </div>
            )}
          </div>
        )}

        {toast ? (
          <div className={`action-toast ${toast.type}`}>
            <span className="icon" aria-hidden>
              {toast.type === 'success' ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"></path>
                  <path d="M9 12l2 2 4-4"></path>
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <path d="M12 9v4"></path>
                  <path d="M12 17h.01"></path>
                </svg>
              )}
            </span>
            {toast.message}
          </div>
        ) : null}
      </form>
    </div>
  );
}

