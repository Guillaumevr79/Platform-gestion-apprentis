import { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { listUsers, deleteUser, resetTempPassword } from "../../api/users";
import ConfirmModal from "../ui/ConfirmModal.jsx";
import passwordResetImg from "../../assets/password_14908806.png";

// Fonction pour formater les rôles en français
const formatRole = (role) => {
  const roleMap = {
    'coordinatrice': 'Coordinatrice',
    'tuteur': 'Tuteur',
    'rh': 'Ressources Humaines',
    'apprenti': 'Apprenti',
    'ma': 'Maître d\'Apprentissage'
  };
  return roleMap[role] || role;
};

// Fonction pour obtenir la couleur du badge selon le rôle
const getRoleColor = (role) => {
  const colorMap = {
    'coordinatrice': '#8b5cf6', // violet
    'tuteur': '#3b82f6', // bleu
    'rh': '#10b981', // vert
    'apprenti': '#f59e0b', // orange
    'ma': '#ef4444' // rouge
  };
  return colorMap[role] || '#6b7280';
};

export default function UserList({ version, onRefresh }) {
  const { token, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [displayCount, setDisplayCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resetPasswordInfo, setResetPasswordInfo] = useState({});
  const [toast, setToast] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmPayload, setConfirmPayload] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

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

  // derive filtered users based on search
  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const name = ((u.first_name || u.full_name || "") + " " + (u.last_name || "")).toLowerCase();
    const email = (u.email || "").toLowerCase();
    const role = (u.role || "").toLowerCase();
    return name.includes(q) || email.includes(q) || role.includes(q);
  });
  const visibleUsers = filteredUsers.slice(0, displayCount);

  const handleDelete = async (id) => {
    setConfirmPayload({ id, type: 'delete' });
    setConfirmAction(() => async () => {
      try {
        await deleteUser(token, id);
        setToast({ message: 'Utilisateur supprimé.', type: 'success' });
        setTimeout(() => setToast(null), 2500);
        if (onRefresh) return onRefresh();
        return loadUsers();
      } catch (err) {
        setToast({ message: err.message || 'Erreur lors de la suppression', type: 'error' });
        setTimeout(() => setToast(null), 3500);
      }
    });
    setConfirmOpen(true);
  };

  if (!user || user.role !== "coordinatrice") {
    return <div>Accès réservé à la coordinatrice.</div>;
  }
  const handleRefresh = () => {
    if (onRefresh) return onRefresh();
    return loadUsers();
  };

  const handleResetPassword = async (id) => {
    setConfirmPayload({ id, type: 'reset' });
    setConfirmAction(() => async () => {
      try {
        const result = await resetTempPassword(token, id);
        setResetPasswordInfo((prev) => ({ ...prev, [id]: result.temporary_password }));
        setToast({ message: "Nouveau mot de passe temporaire : " + result.temporary_password, type: 'success' });
        setTimeout(() => setToast(null), 4500);
      } catch (err) {
        setToast({ message: err.message || "Erreur lors de la réinitialisation du mot de passe", type: 'error' });
        setTimeout(() => setToast(null), 3500);
      }
    });
    setConfirmOpen(true);
  };

  return (
    <div>
      <div className="card-header" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Liste des utilisateurs ({users.length})</h2>
        </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button className="icon-btn refresh" onClick={handleRefresh} disabled={loading} title="Actualiser la liste" aria-label="Actualiser la liste">
              {loading ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M21 12a9 9 0 1 1-3.95-7.19"></path>
                  <polyline points="23 4 23 10 17 10"></polyline>
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M21 12a9 9 0 1 1-3.95-7.19"></path>
                  <polyline points="23 4 23 10 17 10"></polyline>
                </svg>
              )}
            </button>

            {/* expandable search icon -> expands to input on hover/focus */}
            <div className="search-expand search-green" title="Rechercher">
              <div className="search-toggle" tabIndex={0} aria-label="Ouvrir la recherche">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="11" cy="11" r="7"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </div>
              <input
                className="form-control search-input"
                placeholder="Rechercher par nom, email ou rôle..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setDisplayCount(4); }}
                aria-label="Rechercher utilisateurs"
              />
            </div>
          </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      <ConfirmModal
        open={confirmOpen}
        title={confirmPayload && confirmPayload.type === 'delete' ? 'Confirmer la suppression' : 'Confirmer la réinitialisation'}
        message={confirmPayload && confirmPayload.type === 'delete' ? "Voulez-vous vraiment supprimer cet utilisateur ?" : "Régénérer un mot de passe temporaire pour cet utilisateur ?"}
        confirmLabel={confirmPayload && confirmPayload.type === 'delete' ? 'Supprimer' : 'Réinitialiser'}
        confirmClass={confirmPayload && confirmPayload.type === 'delete' ? 'btn small danger' : undefined}
        onConfirm={async () => {
          setConfirmOpen(false);
          if (confirmAction) await confirmAction();
        }}
        onCancel={() => setConfirmOpen(false)}
      />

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
              {visibleUsers.map((u) => (
                <tr key={u.id || u._id}>
                  <td>
                    <strong>{u.first_name || u.full_name} {u.last_name || ""}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span 
                      className="role-badge" 
                      style={{ 
                        backgroundColor: getRoleColor(u.role),
                        color: 'white',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'inline-block',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {formatRole(u.role)}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button className="btn small danger" onClick={() => handleDelete(u.id || u._id)} title="Supprimer l'utilisateur" aria-label={`Supprimer ${u.first_name || ''} ${u.last_name || ''}`}>
                        {/* trash icon */}
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                          <path d="M10 11v6"></path>
                          <path d="M14 11v6"></path>
                          <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                        <button className="btn small reset" onClick={() => handleResetPassword(u.id || u._id)} title="Réinitialiser le mot de passe" aria-label={`Réinitialiser le mot de passe de ${u.first_name || ''} ${u.last_name || ''}`}>
                          {/* framed asset image for reset */}
                          <span className="reset-badge" aria-hidden>
                            <img src={passwordResetImg} alt="reset" className="reset-icon" />
                          </span>
                        </button>
                    </div>
                    {/* temporary password shown via toast; no inline display here */}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(filteredUsers.length > visibleUsers.length || displayCount > 4) && (
            <div className="pager-actions">
              {filteredUsers.length > visibleUsers.length && (
                <button
                  className="ghost"
                  onClick={() => setDisplayCount((c) => c + 4)}
                  aria-label="Afficher plus d'utilisateurs"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span style={{ marginLeft: '0.5rem' }}>Afficher plus</span>
                </button>
              )}

              {displayCount > 4 && (
                <button
                  className="ghost"
                  onClick={() => setDisplayCount((c) => Math.max(4, c - 4))}
                  aria-label="Voir moins d'utilisateurs"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <polyline points="6 15 12 9 18 15"></polyline>
                  </svg>
                  <span style={{ marginLeft: '0.5rem' }}>Voir moins</span>
                </button>
              )}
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
    </div>
  );
}
