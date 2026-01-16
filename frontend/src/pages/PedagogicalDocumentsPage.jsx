import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import {
  listPedagogicalDocuments,
  createPedagogicalDocument,
  updatePedagogicalDocument,
  deletePedagogicalDocument,
  uploadPedagogicalFile,
} from "../api/pedagogicalDocuments.js";
import { downloadFile } from "../utils/fileDownload.js";
import "../styles/pedagogical-documents.css";

export default function PedagogicalDocumentsPage() {
  const { user, token } = useAuth();
  const isCoordinatrice = user?.role === "coordinatrice";

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const [editingDoc, setEditingDoc] = useState(null);

  const initialForm = useMemo(
    () => ({
      title: "",
      description: "",
      publishComment: "",
      isPublished: true,
      file: null,
    }),
    []
  );

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    if (!isCoordinatrice) {
      setShowAll(false);
    }
  }, [isCoordinatrice]);

  useEffect(() => {
    loadDocuments();
  }, [showAll]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listPedagogicalDocuments({
        token,
        includeAll: isCoordinatrice && showAll,
      });
      setDocuments(data);
    } catch (err) {
      setError("Impossible de charger les documents.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingDoc(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.title.trim()) {
      setError("Le titre est obligatoire.");
      return;
    }
    if (!editingDoc && !formData.file) {
      setError("Ajoutez un fichier a publier.");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      let filePayload = {};
      if (formData.file) {
        const uploadResult = await uploadPedagogicalFile(formData.file, token);
        filePayload = {
          file_url: uploadResult.file_url,
          file_name: uploadResult.file_name,
          file_type: formData.file.type || null,
        };
      }

      const payload = {
        title: formData.title.trim(),
        description: formData.description?.trim() || null,
        publish_comment: formData.publishComment?.trim() || null,
        is_published: formData.isPublished,
        ...filePayload,
      };

      if (editingDoc) {
        await updatePedagogicalDocument(editingDoc.id, payload, token);
      } else {
        await createPedagogicalDocument(payload, token);
      }

      resetForm();
      await loadDocuments();
    } catch (err) {
      setError("Impossible d'enregistrer le document.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (doc) => {
    setEditingDoc(doc);
    setFormData({
      title: doc.title || "",
      description: doc.description || "",
      publishComment: doc.publish_comment || "",
      isPublished: doc.is_published,
      file: null,
    });
  };

  const handleDelete = async (docId) => {
    if (!window.confirm("Supprimer ce document pedagogique ?")) {
      return;
    }
    try {
      setSaving(true);
      await deletePedagogicalDocument(docId, token);
      await loadDocuments();
    } catch (err) {
      setError("Impossible de supprimer le document.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (doc) => {
    try {
      setSaving(true);
      await updatePedagogicalDocument(
        doc.id,
        { is_published: !doc.is_published },
        token
      );
      await loadDocuments();
    } catch (err) {
      setError("Impossible de changer le statut.");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pedago-docs-page">
      <div className="pedago-hero">
        <div>
          <h1>Documents pedagogiques</h1>
          <p>Ressources communes publiees par la coordinatrice pour toute la plateforme.</p>
        </div>
        {isCoordinatrice && (
          <div className="view-toggle">
            <button
              className={showAll ? "active" : ""}
              onClick={() => setShowAll(true)}
              type="button"
            >
              Tous
            </button>
            <button
              className={!showAll ? "active" : ""}
              onClick={() => setShowAll(false)}
              type="button"
            >
              Publies
            </button>
          </div>
        )}
      </div>

      {error && <div className="pedago-alert">{error}</div>}

      {isCoordinatrice && (
        <section className="pedago-form-card">
          <div className="pedago-form-header">
            <h2>{editingDoc ? "Modifier un document" : "Publier un document"}</h2>
            {editingDoc && (
              <button type="button" className="ghost" onClick={resetForm}>
                Annuler l'edition
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label>Titre *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Guide de demarrage, support de cours..."
                  required
                />
              </div>
              <div className="form-field">
                <label>Publier maintenant</label>
                <div className="toggle-row">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                    id="publish-toggle"
                  />
                  <span>{formData.isPublished ? "Visible pour tous" : "Brouillon"}</span>
                </div>
              </div>
              <div className="form-field wide">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows="3"
                  placeholder="Contexte, objectifs pedagogiques..."
                />
              </div>
              <div className="form-field wide">
                <label>Commentaire de publication</label>
                <textarea
                  value={formData.publishComment}
                  onChange={(e) => setFormData({ ...formData, publishComment: e.target.value })}
                  rows="2"
                  placeholder="Message visible lors de la publication"
                />
              </div>
              <div className="form-field wide">
                <label>Fichier {editingDoc ? "(laisser vide pour conserver)" : "*"}</label>
                <input
                  type="file"
                  onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
                />
              </div>
            </div>
            <div className="form-actions">
              <button className="primary" type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : editingDoc ? "Mettre a jour" : "Publier"}
              </button>
              <button className="secondary" type="button" onClick={resetForm}>
                Reinitialiser
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="pedago-docs-list">
        {loading ? (
          <p>Chargement...</p>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <p>Aucun document pedagogique pour le moment.</p>
          </div>
        ) : (
          <div className="docs-grid">
            {documents.map((doc) => (
              <article key={doc.id} className="doc-card">
                <div className="doc-card-header">
                  <h3>{doc.title}</h3>
                  <span className={`status ${doc.is_published ? "published" : "draft"}`}>
                    {doc.is_published ? "PUBLIÉ" : "BROUILLON"}
                  </span>
                </div>
                {doc.description && <p className="doc-desc">{doc.description}</p>}
                {doc.publish_comment && (
                  <p className="doc-comment">"{doc.publish_comment}"</p>
                )}
                <div className="doc-meta">
                  <span>{doc.file_name}</span>
                  <span>
                    {doc.published_at
                      ? new Date(doc.published_at).toLocaleDateString("fr-FR")
                      : doc.created_at
                        ? new Date(doc.created_at).toLocaleDateString("fr-FR")
                        : ""}
                  </span>
                </div>
                <div className="doc-actions">
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => downloadFile(doc.file_url, doc.file_name, token)}
                  >
                    Telecharger
                  </button>
                  {isCoordinatrice && (
                    <>
                      <button type="button" className="ghost" onClick={() => handleEdit(doc)}>
                        Modifier
                      </button>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => togglePublish(doc)}
                      >
                        {doc.is_published ? "Depublier" : "Publier"}
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleDelete(doc.id)}
                      >
                        Supprimer
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
