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
    <div className="card">
      <div className="card-header">
        <h2>Créer un nouvel utilisateur</h2>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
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
        
        <div className="form-group">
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
        
        <div className="form-group">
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
        
        <div className="form-group">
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
        
        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Création en cours..." : "Créer l'utilisateur"}
        </button>

        {error && <div className="alert alert-error">{error}</div>}
        {success && (
          <div className="alert alert-success">
            {success}
            {tempPassword && (
              <div>
                <strong>Mot de passe temporaire :</strong>
                <code className="temporary-password">{tempPassword}</code>
                <p><small>Communiquez ce mot de passe à l'utilisateur de manière sécurisée.</small></p>
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
