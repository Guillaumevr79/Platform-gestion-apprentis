import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { listUsers } from "../../api/users";
import { createRelation } from "../../api/relations";

const RELATION_TYPES = ["tuteur", "maitre", "rh"];

export default function AssignRelationForm({ version }) {
  const { token, user } = useAuth();
  const [apprentis, setApprentis] = useState([]);
  const [responsables, setResponsables] = useState([]);
  const [apprentiId, setApprentiId] = useState("");
  const [responsableId, setResponsableId] = useState("");
  const [relationType, setRelationType] = useState("tuteur");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const load = async () => {
      if (!token || !user || user.role !== "coordinatrice") return;
      try {
        const allUsers = await listUsers(token, { skip: 0, limit: 100 });
        // API may return either an array or an object { users: [...] }
        const usersArray = Array.isArray(allUsers) ? allUsers : (allUsers.users || []);
        setApprentis(usersArray.filter((u) => u.role === "apprenti"));
        // Restriction: seulement Maître d'apprentissage et Tuteur pédagogique comme responsables
        setResponsables(usersArray.filter((u) => u.role === "maitre_apprentissage" || u.role === "tuteur_pedagogique"));
      } catch (err) {
        console.warn(err);
      }
    };
    load();
  }, [token, user, version]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setMessage(null);
    try {
      await createRelation(token, { apprenti_id: apprentiId, responsable_id: responsableId, relation_type: relationType });
      setMessage("Relation créée");
      // refresh users lists to reflect any status change
      try {
        const allUsers = await listUsers(token, { skip: 0, limit: 100 });
        const usersArray = Array.isArray(allUsers) ? allUsers : (allUsers.users || []);
        setApprentis(usersArray.filter((u) => u.role === "apprenti"));
        // Restriction: seulement Maître d'apprentissage et Tuteur pédagogique comme responsables
        setResponsables(usersArray.filter((u) => u.role === "maitre_apprentissage" || u.role === "tuteur_pedagogique"));
      } catch (err) {
        console.warn("Could not refresh users after creating relation", err);
      }
    } catch (err) {
      setMessage(err.message || "Erreur lors de la création de la relation");
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== "coordinatrice") return <div>Accès réservé à la coordinatrice.</div>;

  return (
    <form onSubmit={handleSubmit} className="assign-relation-form" style={{ display: 'grid', gap: '0.75rem' }}>
      {message && <div className="info">{message}</div>}
      <div className="form-row">
        <label className="form-label">Apprenti</label>
        <select className="form-control" value={apprentiId} onChange={(e) => setApprentiId(e.target.value)} required>
          <option value="">-- Choisir --</option>
          {apprentis.map((a) => (
            <option key={a.id || a._id} value={a.id || a._id}>
              {a.first_name || a.full_name} {a.last_name || ""} ({a.email})
            </option>
          ))}
        </select>
      </div>
      <div className="form-row">
        <label className="form-label">Responsable</label>
        <select className="form-control" value={responsableId} onChange={(e) => setResponsableId(e.target.value)} required>
          <option value="">-- Choisir --</option>
          {responsables.map((r) => (
            <option key={r.id || r._id} value={r.id || r._id}>
              {r.first_name || r.full_name} {r.last_name || ""} ({r.role})
            </option>
          ))}
        </select>
      </div>
      <div className="form-row">
        <label className="form-label">Type de relation</label>
        <select className="form-control" value={relationType} onChange={(e) => setRelationType(e.target.value)}>
          {RELATION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn" type="submit" disabled={loading}>{loading ? "Création..." : "Assigner"}</button>
      </div>
    </form>
  );
}
