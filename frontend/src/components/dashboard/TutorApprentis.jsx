import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { getResponsableApprentis } from "../../api/relations.js";

export default function TutorApprentis() {
  const { user, token } = useAuth();
  const [apprentis, setApprentis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
