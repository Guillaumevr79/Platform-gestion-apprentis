import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { getUser, resetTempPassword } from "../api/users.js";
import { getApprentiResponsables } from "../api/relations.js";

export function ApprentiProfile() {
  const { id } = useParams();
  const { token } = useAuth();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [responsables, setResponsables] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getUser(token, id);
        setUser(data);
        // load responsables if any
        try {
          const resp = await getApprentiResponsables(token, id);
          setResponsables(resp || []);
        } catch (err) {
          // ignore responsables errors for now
          console.warn("could not load responsables", err);
        }
      } catch (err) {
        console.error(err);
        setError(err.message || "Erreur lors du chargement");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, token]);

  if (loading) return <p>Chargement…</p>;
  if (error) return <p className="error">{error}</p>;
  if (!user) return <p>Utilisateur introuvable.</p>;

  return (
    <section className="card" style={{ maxWidth: 800, margin: '1.5rem auto' }}>
      <h2>Fiche apprenti</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <button className="ghost" onClick={() => navigate(-1)}>Retour</button>
        {user && user.is_temp_password && (
          <button
            className="btn"
            disabled={actionLoading}
            onClick={async () => {
              setActionLoading(true);
              try {
                await resetTempPassword(token, user.id);
                alert("Mot de passe temporaire régénéré et envoyé par email (ou affiché en dev)");
              } catch (err) {
                alert(err.message || "Erreur lors de la réinitialisation");
              } finally {
                setActionLoading(false);
              }
            }}
          >
            Réinitialiser mot de passe
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <p><strong>Prénom</strong><br />{user.first_name || '-'}</p>
          <p><strong>Nom</strong><br />{user.last_name || '-'}</p>
          <p><strong>Email</strong><br />{user.email}</p>
        </div>
        <div>
          <p><strong>Rôle</strong><br />{user.role}</p>
          <p><strong>Statut</strong><br />{user.is_temp_password ? 'Mot de passe temporaire' : 'Actif'}</p>
        </div>
      </div>
      <div style={{ marginTop: 16 }}>
        <h3>Responsables</h3>
        {responsables.length === 0 ? (
          <p>Aucun responsable assigné.</p>
        ) : (
          <ul>
            {responsables.map((r) => (
              <li key={r.id}>{r.first_name} {r.last_name} — {r.role} — {r.email}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
