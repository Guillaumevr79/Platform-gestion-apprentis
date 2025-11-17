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
    <section className="panel">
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
                <td>{a.last_name || "-"}</td>
                <td>{a.first_name || "-"}</td>
                <td>{a.email}</td>
                  <td>
                    {/* Navigate to apprenti profile (SPA) */}
                    <button className="btn small" onClick={() => navigate(`/apprenti/${a.id}`)}>
                      Voir
                    </button>
                  </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
