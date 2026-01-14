import React, { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { createUser } from "../../api/users";
import { listEtablissements } from "../../api/admin";
import { listPromotions } from "../../api/admin";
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
  const { token, user: currentUser } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    role: "apprenti",
    etablissement_id: "",
    promotion_id: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [tempPassword, setTempPassword] = useState(null);
  const [toast, setToast] = useState(null);
  const [copyStatus, setCopyStatus] = useState(null);
  const [etablissements, setEtablissements] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [etabDisabled, setEtabDisabled] = useState(false);

  // Load etablissements
  React.useEffect(() => {
    let mounted = true;
    async function fetchEtabs() {
      try {
        const data = await listEtablissements();
        if (mounted) {
          // If current user is a coordinatrice, restrict to her etablissement
          if (currentUser && currentUser.role === 'coordinatrice') {
            // If coordinator has an etablissement_id, use only that
            if (currentUser.etablissement_id) {
              setEtablissements(data.filter(e => e.id === currentUser.etablissement_id));
              setFormData(prev => ({ ...prev, etablissement_id: String(currentUser.etablissement_id) }));
              setEtabDisabled(true);
              // Load promotions for the coordinator's etab
              fetchPromotionsForEtab(String(currentUser.etablissement_id));
            } else {
              // Coordinator without etablissement (edge case) - show full list but keep select enabled
              setEtablissements(data);
            }
          } else {
            setEtablissements(data);
          }
        }
      } catch (err) {
        // ignore
      }
    }
    fetchEtabs();
    return () => { mounted = false };
  }, [currentUser]);

  // Fetch promotions for a given etablissement
  async function fetchPromotionsForEtab(etabId) {
    try {
      if (!etabId) {
        setPromotions([]);
        return;
      }
      const promos = await listPromotions(parseInt(etabId));
      setPromotions(promos || []);
    } catch (err) {
      setPromotions([]);
    }
  }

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

      if (formData.role === 'apprenti') {
        if (formData.etablissement_id) payload.etablissement_id = parseInt(formData.etablissement_id);
        if (formData.promotion_id) payload.promotion_id = parseInt(formData.promotion_id);
      }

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
        etablissement_id: "",
        promotion_id: ""
      });
      setPromotions([]);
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

    // When etablissement changes, load promotions for it and reset promotion selection
    if (id === 'etablissement_id') {
      setFormData(prev => ({ ...prev, promotion_id: '' }));
      fetchPromotionsForEtab(value);
    }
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

        {formData.role === 'apprenti' && (
          <>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="etablissement_id">Établissement</label>
              {etabDisabled ? (
                // Show readonly field for coordinatrice assigned etablissement
                <input className="form-control" type="text" value={(etablissements[0] && etablissements[0].name) || ''} disabled />
              ) : (
                <select
                  className="form-control"
                  id="etablissement_id"
                  value={formData.etablissement_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">-- Sélectionner un établissement --</option>
                  {etablissements.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="promotion_id">Promotion</label>
              <select
                className="form-control"
                id="promotion_id"
                value={formData.promotion_id}
                onChange={handleChange}
              >
                <option value="">-- Sélectionner une promotion (optionnel) --</option>
                {promotions.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.year})</option>
                ))}
              </select>
            </div>

          </>
        )}
        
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

