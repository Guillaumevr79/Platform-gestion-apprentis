import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { listUsers, deleteUser, resetTempPassword } from "../../api/users";

export default function UserList({ version, onRefresh }) {
  const { token, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resetPasswordInfo, setResetPasswordInfo] = useState({});

  const loadUsers = async () => {
    if (!token || !user || user.role !== "coordinatrice") return;
    setLoading(true);
    try {
      const data = await listUsers(token, { skip: 0, limit: 100 });
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err.message || "Erreur lors du chargement des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [token, user, version]);

  const handleDelete = async (id) => {
    if (!confirm("Confirmer la suppression de l'utilisateur ?")) return;
    try {
      await deleteUser(token, id);
      if (onRefresh) {
        onRefresh();
      } else {
        loadUsers();
      }
    } catch (err) {
      alert(err.message || "Erreur lors de la suppression");
    }
  };

  if (!user || user.role !== "coordinatrice") {
    return <div>Accès réservé à la coordinatrice.</div>;
  }
  const handleRefresh = () => {
    if (onRefresh) return onRefresh();
    return loadUsers();
  };

  const handleResetPassword = async (id) => {
    if (!window.confirm("Régénérer un mot de passe temporaire pour cet utilisateur ?")) return;
    try {
      const result = await resetTempPassword(token, id);
      setResetPasswordInfo((prev) => ({ ...prev, [id]: result.temporary_password }));
      alert("Nouveau mot de passe temporaire : " + result.temporary_password);
    } catch (err) {
      alert(err.message || "Erreur lors de la réinitialisation du mot de passe");
    }
  };

  return (
    <div>
      <div className="card-header">
        <h2>Liste des utilisateurs ({users.length})</h2>
        <button className="btn" onClick={handleRefresh} disabled={loading}>
          {loading ? "Actualisation..." : "Actualiser"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading">Chargement...</div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
          Aucun utilisateur trouvé
        </div>
      ) : (
        <div className="table-responsive">
          <table className="user-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id || u._id}>
                  <td>
                    <strong>{u.first_name || u.full_name} {u.last_name || ""}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className="chip">{u.role}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button onClick={() => handleDelete(u.id || u._id)} title="Supprimer l'utilisateur">
                        Supprimer
                      </button>
                      <button onClick={() => handleResetPassword(u.id || u._id)} title="Réinitialiser le mot de passe">
                        Réinitialiser MDP
                      </button>
                    </div>
                    {resetPasswordInfo[u.id || u._id] && (
                      <div className="alert alert-success" style={{marginTop: '0.5rem'}}>
                        <strong>Mot de passe temporaire :</strong>
                        <code className="temporary-password">{resetPasswordInfo[u.id || u._id]}</code>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
