import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth.js";

const ROLE_LABELS = {
  apprenti: "Apprenant",
  coordinatrice: "Coordinatrice",
  tuteur_pedagogique: "Tuteur pédagogique",
  maitre_apprentissage: "Maître d'apprentissage",
  rh_entreprise: "RH entreprise",
  intervenant: "Intervenant",
};

const EMPTY_VALUE = "Non renseigné";

const TABS = [
  { id: "profile", label: "Profil" },
  { id: "documents", label: "Documents" },
];

const formatDate = (value, withTime = false) => {
  if (!value) return EMPTY_VALUE;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return EMPTY_VALUE;
  const date = parsed.toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" });
  if (!withTime) return date;
  const time = parsed.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} à ${time}`;
};

const buildInitialForm = (user) => ({
  full_name: user?.full_name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || "",
  phone: user?.phone || "",
  email: user?.email || "",
  civility: user?.civility || "Non renseigné",
  birthDate: user?.birthDate || "",
  nationality: user?.nationality || "Non renseigné",
  address: user?.address || "",
  city: user?.city || "",
  postalCode: user?.postalCode || "",
  socialSecurityNumber: user?.socialSecurityNumber || "",
});

const initialsFrom = (user) => {
  if (!user) return "?";
  if (user.full_name) {
    const parts = user.full_name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (user.first_name && user.last_name) {
    return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase();
  }
  if (user.email) {
    return user.email.slice(0, 2).toUpperCase();
  }
  return "?";
};

const infoGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "1.5rem",
  marginTop: "1.5rem",
};

export function ProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const initialForm = useMemo(() => buildInitialForm(user), [user]);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [messageType, setMessageType] = useState(null);

  useEffect(() => {
    setForm(initialForm);
  }, [initialForm]);

  const currentUser = user;

  // Informations personnelles à afficher
  const personalInfo = [
    { label: "Civilité", value: currentUser?.civility || EMPTY_VALUE },
    { label: "Prénom Nom", value: `${currentUser?.first_name || ''} ${currentUser?.last_name || ''}`.trim() || EMPTY_VALUE },
    { label: "Email", value: currentUser?.email || EMPTY_VALUE },
    { label: "Téléphone", value: currentUser?.phone || EMPTY_VALUE },
    { label: "Date de naissance", value: currentUser?.birthDate ? formatDate(currentUser.birthDate) : EMPTY_VALUE },
    { label: "Nationalité", value: currentUser?.nationality || EMPTY_VALUE },
    { label: "Adresse", value: currentUser?.address || EMPTY_VALUE },
    { label: "Ville", value: currentUser?.city || EMPTY_VALUE },
    { label: "Code postal", value: currentUser?.postalCode || EMPTY_VALUE },
    { label: "Numéro SS", value: currentUser?.socialSecurityNumber || EMPTY_VALUE },
    { label: "Rôle", value: ROLE_LABELS[currentUser?.role] || currentUser?.role || EMPTY_VALUE },
    { label: "Inscription", value: formatDate(currentUser?.created_at, true) || EMPTY_VALUE },
  ];
  if (!currentUser) {
    return (
      <section className="card" style={{ padding: "2rem", textAlign: "center" }}>
        <p>Chargement du profil...</p>
      </section>
    );
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const closeEditor = () => {
    setIsEditing(false);
    setError(null);
    setForm(initialForm);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    setMessageType(null);

    try {
      // Validation basique
      if (!form.full_name.trim()) {
        throw new Error("Le nom complet est requis");
      }

      await updateProfile({
        full_name: form.full_name.trim() || null,
        phone: form.phone.trim() || null,
      });

      setMessage("Votre profil a été mis à jour avec succès.");
      setMessageType("success");
      setIsEditing(false);
      setForm(initialForm);
    } catch (err) {
      setError(err.message || "Une erreur s'est produite");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Hero Section */}
      <section className="card" style={{ padding: "2rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center", flex: "1 1 auto" }}>
            {/* Avatar */}
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "700",
                fontSize: "1.75rem",
                color: "white",
                flexShrink: 0,
                boxShadow: "0 4px 12px rgba(102, 126, 234, 0.3)",
              }}
            >
              {initialsFrom(currentUser)}
            </div>

            {/* User Info */}
            <div>
              <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.875rem", fontWeight: "600", color: "#666", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Mon profil
              </p>
              <h1 style={{ margin: "0 0 0.5rem 0", fontSize: "1.875rem", fontWeight: "700" }}>
                {currentUser.full_name || currentUser.first_name || currentUser.email}
              </h1>
              <p style={{ margin: 0, color: "#999" }}>
                {ROLE_LABELS[currentUser.role] || currentUser.role}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", alignItems: "flex-end" }}>
            <button
              type="button"
              onClick={() => (isEditing ? closeEditor() : setIsEditing(true))}
              style={{
                padding: "0.625rem 1.25rem",
                background: isEditing ? "#f0f0f0" : "#667eea",
                color: isEditing ? "#333" : "white",
                border: "none",
                borderRadius: "6px",
                fontWeight: "600",
                cursor: "pointer",
                fontSize: "0.875rem",
              }}
            >
              {isEditing ? "Fermer" : "Modifier mon profil"}
            </button>
            {currentUser.last_login_at && (
              <p style={{ margin: 0, fontSize: "0.875rem", color: "#999" }}>
                Dernière connexion: {formatDate(currentUser.last_login_at, true)}
              </p>
            )}
          </div>
        </div>

        {/* Status Badge */}
        <div
          style={{
            marginTop: "1.5rem",
            padding: "1rem",
            borderRadius: "8px",
            background: currentUser.is_temp_password ? "rgba(255, 193, 7, 0.1)" : "rgba(76, 175, 80, 0.1)",
            borderLeft: `4px solid ${currentUser.is_temp_password ? "#ffc107" : "#4caf50"}`,
          }}
        >
          <p style={{ margin: 0, fontWeight: "600", color: currentUser.is_temp_password ? "#f57f17" : "#2e7d32" }}>
            {currentUser.is_temp_password ? "Action requise" : "Compte actif"}
          </p>
          <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.875rem", color: "#666" }}>
            {currentUser.is_temp_password
              ? "Votre mot de passe est temporaire. Veuillez le modifier."
              : "Votre compte est opérationnel."}
          </p>
        </div>

        {/* Tabs Navigation */}
        <nav
          style={{
            marginTop: "1.5rem",
            display: "flex",
            gap: "0.5rem",
            borderBottom: "1px solid #eee",
          }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "0.75rem 1.25rem",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.875rem",
                borderBottom: activeTab === tab.id ? "2px solid #667eea" : "2px solid transparent",
                color: activeTab === tab.id ? "#667eea" : "#999",
                transition: "all 200ms ease",
              }}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </section>

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", maxWidth: "100%" }}>
          {/* Left Column: Information */}
          <section className="card" style={{ padding: "1.5rem" }}>
            <div style={{ marginBottom: "1rem" }}>
              <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Informations
              </p>
              <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700" }}>
                Identité
              </h2>
            </div>

            <div style={infoGridStyle}>
              {personalInfo.map((item) => (
                <div key={item.label}>
                  <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    {item.label}
                  </p>
                  <p style={{ margin: 0, fontSize: "1rem", fontWeight: "500" }}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Right Column: Edit Form */}
          <section className="card" style={{ padding: "1.5rem" }}>
            <div style={{ marginBottom: "1rem" }}>
              <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Édition
              </p>
              <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700" }}>
                Mes informations
              </h2>
            </div>

            {!isEditing ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Nom complet
                  </p>
                  <p style={{ margin: 0, fontSize: "1rem" }}>
                    {currentUser.full_name || `${currentUser.first_name} ${currentUser.last_name}`.trim() || EMPTY_VALUE}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Téléphone
                  </p>
                  <p style={{ margin: 0, fontSize: "1rem" }}>
                    {currentUser.phone || EMPTY_VALUE}
                  </p>
                </div>
                {message && (
                  <p
                    style={{
                      margin: "0.5rem 0 0 0",
                      padding: "0.75rem",
                      background: "rgba(76, 175, 80, 0.1)",
                      color: "#2e7d32",
                      borderRadius: "4px",
                      fontSize: "0.875rem",
                    }}
                  >
                    ✓ {message}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <label style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Nom complet
                  </span>
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Jean Dupont"
                    style={{
                      padding: "0.75rem",
                      border: "1px solid #ddd",
                      borderRadius: "6px",
                      fontSize: "1rem",
                      fontFamily: "inherit",
                    }}
                    disabled={saving}
                  />
                </label>

                <label style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Téléphone
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+33 6 12 34 56 78"
                    style={{
                      padding: "0.75rem",
                      border: "1px solid #ddd",
                      borderRadius: "6px",
                      fontSize: "1rem",
                      fontFamily: "inherit",
                    }}
                    disabled={saving}
                  />
                </label>

                {message && (
                  <p
                    style={{
                      margin: 0,
                      padding: "0.75rem",
                      background: "rgba(76, 175, 80, 0.1)",
                      color: "#2e7d32",
                      borderRadius: "4px",
                      fontSize: "0.875rem",
                    }}
                  >
                    ✓ {message}
                  </p>
                )}

                {error && (
                  <p
                    style={{
                      margin: 0,
                      padding: "0.75rem",
                      background: "rgba(244, 67, 54, 0.1)",
                      color: "#d32f2f",
                      borderRadius: "4px",
                      fontSize: "0.875rem",
                    }}
                  >
                    ✗ {error}
                  </p>
                )}

                <div style={{ display: "flex", gap: "0.75rem" }}>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      flex: 1,
                      padding: "0.75rem 1.25rem",
                      background: "#667eea",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "600",
                      fontSize: "0.875rem",
                      cursor: "pointer",
                      opacity: saving ? 0.6 : 1,
                    }}
                  >
                    {saving ? "Enregistrement..." : "Enregistrer"}
                  </button>
                  <button
                    type="button"
                    onClick={closeEditor}
                    disabled={saving}
                    style={{
                      flex: 1,
                      padding: "0.75rem 1.25rem",
                      background: "transparent",
                      color: "#667eea",
                      border: "1px solid #667eea",
                      borderRadius: "6px",
                      fontWeight: "600",
                      fontSize: "0.875rem",
                      cursor: "pointer",
                      opacity: saving ? 0.6 : 1,
                    }}
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === "documents" && (
        <section className="card" style={{ padding: "1.5rem" }}>
          <div style={{ marginBottom: "1rem" }}>
            <p style={{ margin: "0 0 0.5rem 0", fontSize: "0.75rem", fontWeight: "700", color: "#667eea", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Documents
            </p>
            <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: "700" }}>
              Vos documents
            </h2>
          </div>

          <div style={{ textAlign: "center", padding: "2rem", color: "#999" }}>
            <p>Aucun document disponible pour le moment.</p>
            <p style={{ fontSize: "0.875rem" }}>Les documents partagés apparaîtront ici.</p>
          </div>
        </section>
      )}
    </div>
  );
}
