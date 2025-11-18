import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { firstLoginChangePassword } from "../api/firstLogin.js";

export function ChangePasswordPage() {
  const { user, token, logout } = useAuth();
  const [tempPassword, setTempPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  if (!user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await firstLoginChangePassword(token, { temp_password: tempPassword, new_password: newPassword });
      // After successful change, force logout so user re-login with new password
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Erreur lors du changement de mot de passe");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card panel">
      <h2>Changement de mot de passe initial</h2>
      <p>Vous utilisez un mot de passe temporaire. Veuillez définir un nouveau mot de passe.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <label>Mot de passe temporaire</label>
          <input type="password" value={tempPassword} onChange={(e) => setTempPassword(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Nouveau mot de passe</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        </div>
        {error && <p className="error">{error}</p>}
        <div style={{ marginTop: '1rem' }}>
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "En cours..." : "Valider et se déconnecter"}
          </button>
        </div>
      </form>
    </section>
  );
}
