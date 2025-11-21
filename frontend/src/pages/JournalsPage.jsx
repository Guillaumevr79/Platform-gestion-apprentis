import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiFetch } from "../api/client";
import "../styles/journals.css";

export function JournalsPage() {
  const { user } = useAuth();
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchJournals();
  }, []);

  const fetchJournals = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const data = await apiFetch("/journals/my-journals", { token });
      setJournals(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="journals-page">
        <div className="loading">Chargement des journaux...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="journals-page">
        <div className="error-message">Erreur : {error}</div>
      </div>
    );
  }

  return (
    <div className="journals-page">
      <div className="page-header">
        <h1>Mes Journaux</h1>
        <p>Consultez et gérez vos journaux de formation</p>
      </div>

      {journals.length === 0 ? (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          <h3>Aucun journal pour le moment</h3>
          <p>Vos journaux de formation apparaîtront ici</p>
        </div>
      ) : (
        <div className="journals-grid">
          {journals.map((journal) => (
            <div key={journal.id} className="journal-card">
              <div className="journal-header">
                <h3>{journal.title || "Journal sans titre"}</h3>
                <span className="journal-date">
                  {new Date(journal.created_at).toLocaleDateString("fr-FR")}
                </span>
              </div>
              <p className="journal-content">
                {journal.content?.substring(0, 150)}...
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
