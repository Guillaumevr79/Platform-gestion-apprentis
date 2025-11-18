import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { getResponsableApprentis } from "../../api/relations.js";
import { resetTempPassword, deleteUser } from "../../api/users.js";
import ConfirmModal from "../ui/ConfirmModal.jsx";

export default function TutorApprentis() {
  const { user, token } = useAuth();
  const [apprentis, setApprentis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resettingIds, setResettingIds] = useState([]);
  const [deletingIds, setDeletingIds] = useState([]);
  const [toast, setToast] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmPayload, setConfirmPayload] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getResponsableApprentis(token, user.id);
        // API returns array of users
        setApprentis(data || []);
      } catch (err) {
        console.error(err);
        setError(err.message || "Erreur lors du chargement");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user, token]);

  if (!user) return null;

  return (
    <section className="panel" style={{ width: "100%" }}>
      <h3>Mes apprentis</h3>
      {loading && <p>Chargement…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && (
        <table className="table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Prénom</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {apprentis.length === 0 && (
              <tr>
                <td colSpan="4">Aucun apprenti assigné.</td>
              </tr>
            )}
            {apprentis.map((a) => (
              <tr key={a.id}>
                <td data-label="Nom"><div className="row-inner">{a.last_name || "-"}</div></td>
                <td data-label="Prénom"><div className="row-inner">{a.first_name || "-"}</div></td>
                <td data-label="Email"><div className="row-inner">{a.email}</div></td>
                <td data-label="Actions">
                  <div className="row-inner">
                    {/* Navigate to apprenti profile (SPA) with an eye icon */}
                    <button
                      className="btn small"
                      onClick={() => navigate(`/apprenti/${a.id}`)}
                      aria-label={`Voir le profil de ${a.first_name || ''} ${a.last_name || ''}`}
                      title="Voir"
                    >
                      {/* simple eye icon */}
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    </button>
                    {/* Reset password button */}
                    <button
                      className="btn small reset"
                      onClick={() => {
                        setConfirmPayload({ id: a.id, type: 'reset' });
                        setConfirmAction(() => async () => {
                          if (resettingIds.includes(a.id)) return;
                          setResettingIds((s) => [...s, a.id]);
                          try {
                            const res = await resetTempPassword(token, a.id);
                            setToast({ message: "Mot de passe temporaire réinitialisé. L'utilisateur recevra un email.", type: 'success' });
                            setTimeout(() => setToast(null), 2500);
                          } catch (err) {
                            console.error(err);
                            setToast({ message: "Erreur lors de la réinitialisation : " + (err.message || err), type: 'error' });
                            setTimeout(() => setToast(null), 3500);
                          } finally {
                            setResettingIds((s) => s.filter((id) => id !== a.id));
                          }
                        });
                        setConfirmOpen(true);
                      }}
                      aria-label={`Réinitialiser le mot de passe de ${a.first_name || ''} ${a.last_name || ''}`}
                      title="Réinitialiser le mot de passe"
                    >
                      {/* reset / rotate icon */}
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="23 4 23 10 17 10"></polyline>
                        <path d="M20.49 15a8 8 0 1 1-1.39-9.71"></path>
                      </svg>
                    </button>

                    {/* Delete button */}
                    <button
                      className="btn small danger"
                      onClick={() => {
                        setConfirmPayload({ id: a.id, type: 'delete' });
                        setConfirmAction(() => async () => {
                          if (deletingIds.includes(a.id)) return;
                          setDeletingIds((s) => [...s, a.id]);
                          try {
                            await deleteUser(token, a.id);
                            setApprentis((prev) => prev.filter((u) => u.id !== a.id));
                            setToast({ message: "Utilisateur supprimé.", type: 'success' });
                            setTimeout(() => setToast(null), 2500);
                          } catch (err) {
                            console.error(err);
                            setToast({ message: "Erreur lors de la suppression : " + (err.message || err), type: 'error' });
                            setTimeout(() => setToast(null), 3500);
                          } finally {
                            setDeletingIds((s) => s.filter((id) => id !== a.id));
                          }
                        });
                        setConfirmOpen(true);
                      }}
                      aria-label={`Supprimer ${a.first_name || ''} ${a.last_name || ''}`}
                      title="Supprimer"
                    >
                      {/* trash icon */}
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                        <path d="M10 11v6"></path>
                        <path d="M14 11v6"></path>
                        <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path>
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
      <ConfirmModal
        open={confirmOpen}
        title={confirmPayload && confirmPayload.type === 'delete' ? 'Confirmer la suppression' : 'Confirmer la réinitialisation'}
        message={confirmPayload && confirmPayload.type === 'delete' ? "Voulez-vous vraiment supprimer cet utilisateur ?" : "Régénérer un mot de passe temporaire pour cet utilisateur ?"}
        confirmLabel={confirmPayload && confirmPayload.type === 'delete' ? 'Supprimer' : 'Réinitialiser'}
        onConfirm={async () => {
          setConfirmOpen(false);
          if (confirmAction) await confirmAction();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
