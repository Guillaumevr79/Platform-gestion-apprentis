import { useEffect, useState } from "react";

import { fetchResources } from "../../api/resources.js";
import { useAuth } from "../../hooks/useAuth.js";

export function ResourceList() {
  const { token, user } = useAuth();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return;
    const loadResources = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchResources(token);
        setResources(data.resources || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadResources();
  }, [token]);

  if (!token) return null;

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <p className="eyebrow">Connecté en tant que</p>
          <h2>{user?.full_name || user?.email}</h2>
          <p className="chip">Rôle : {user?.role}</p>
        </div>
      </header>
      {loading && <p>Chargement des ressources...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && (
        <ul className="resource-list">
          {resources.map((resource) => (
            <li key={resource.name}>
              <h3>{resource.name}</h3>
              <p>{resource.description}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
