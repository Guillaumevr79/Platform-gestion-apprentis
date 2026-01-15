import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { apiFetch } from "../api/client";
import { getDepositStatus } from "../api/admin.js";
import "../styles/deliverables.css";

export function DeliverablesPage() {
  const { user, token } = useAuth();
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [depositStatus, setDepositStatus] = useState(null);

  useEffect(() => {
    if (token) {
      fetchDeliverables();
      fetchDepositStatus();
    }
  }, [token]);

  const fetchDepositStatus = async () => {
    try {
      const status = await getDepositStatus('deliverable');
      setDepositStatus(status);
    } catch (err) {
      console.error('Erreur lors de la récupération du statut des zones de dépôt:', err);
    }
  };

  const fetchDeliverables = async () => {
    try {
      setLoading(true);
      const data = await apiFetch("/deliverables/my-deliverables", { token });
      setDeliverables(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: "En attente", class: "status-pending" },
      approved: { label: "Approuvé", class: "status-approved" },
      rejected: { label: "Rejeté", class: "status-rejected" },
    };
    return badges[status] || { label: status, class: "status-default" };
  };

  if (loading) {
    return (
      <div className="deliverables-page">
        <div className="loading">Chargement des livrables...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="deliverables-page">
        <div className="error-message">Erreur : {error}</div>
      </div>
    );
  }

  return (
    <div className="deliverables-page">
      <div className="page-header">
        <h1>Mes Livrables</h1>
        <p>Suivez l'état de vos livrables et documents</p>
      </div>

      {depositStatus && !depositStatus.is_open && (
        <div className="alert alert-error" style={{ marginTop: '12px' }}>
          {depositStatus.message || `Les dépôts sont actuellement fermés (${depositStatus.zone_name || 'zone'}).`}
        </div>
      )}

      {deliverables.length === 0 ? (
        <div className="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
          </svg>
          <h3>Aucun livrable pour le moment</h3>
          <p>Vos livrables et documents apparaîtront ici</p>
        </div>
      ) : (
        <div className="deliverables-grid">
          {deliverables.map((deliverable) => {
            const statusInfo = getStatusBadge(deliverable.status);
            return (
              <div key={deliverable.id} className="deliverable-card">
                <div className="deliverable-header">
                  <h3>{deliverable.title || "Livrable sans titre"}</h3>
                  <span className={`status-badge ${statusInfo.class}`}>
                    {statusInfo.label}
                  </span>
                </div>
                <p className="deliverable-desc">
                  {deliverable.description || "Aucune description"}
                </p>
                <div className="deliverable-footer">
                  <span className="deliverable-date">
                    {new Date(deliverable.created_at).toLocaleDateString("fr-FR")}
                  </span>
                  {deliverable.file_url && (
                    <a
                      href={deliverable.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="view-link"
                    >
                      Voir le fichier
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
