import React, { useEffect, useState } from 'react';
import { Edit2, Trash2, Plus } from 'react-feather';

const styles = `
  .admin-page {
    padding: 2rem;
    max-width: 1200px;
    margin: 0 auto;
  }

  .admin-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 1rem;
  }

  .admin-header h1 {
    font-size: 2rem;
    font-weight: 600;
    color: #1f2937;
  }

  .btn-add {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
    color: white;
    border: none;
    border-radius: 0.5rem;
    cursor: pointer;
    font-weight: 500;
    transition: all 0.3s ease;
  }

  .btn-add:hover {
    background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
  }

  .error-message {
    padding: 1rem;
    background: #fee2e2;
    color: #991b1b;
    border-radius: 0.5rem;
    margin-bottom: 1rem;
  }

  .users-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1.5rem;
  }

  .user-card {
    background: white;
    border: 1px solid #e5e7eb;
    border-radius: 0.75rem;
    padding: 1.5rem;
    transition: all 0.3s ease;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  }

  .user-card:hover {
    border-color: #3b82f6;
    box-shadow: 0 4px 12px rgba(59, 130, 246, 0.1);
  }

  .user-info h3 {
    font-size: 1.125rem;
    font-weight: 600;
    color: #1f2937;
    margin-bottom: 0.5rem;
  }

  .user-email {
    color: #6b7280;
    font-size: 0.875rem;
    margin-bottom: 0.5rem;
  }

  .user-role {
    color: #3b82f6;
    font-weight: 500;
    font-size: 0.875rem;
    margin-bottom: 0.5rem;
    background: #eff6ff;
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
    display: inline-block;
  }

  .user-phone {
    color: #6b7280;
    font-size: 0.875rem;
    margin-bottom: 0.5rem;
  }

  .user-status {
    font-size: 0.875rem;
    font-weight: 500;
    margin-top: 0.5rem;
  }

  .user-status.active {
    color: #059669;
  }

  .user-status.inactive {
    color: #dc2626;
  }

  .user-actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 1rem;
    border-top: 1px solid #e5e7eb;
    padding-top: 1rem;
  }

  .btn-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border: 1px solid #d1d5db;
    background: white;
    border-radius: 0.5rem;
    cursor: pointer;
    transition: all 0.3s ease;
    color: #6b7280;
  }

  .btn-icon:hover {
    color: #3b82f6;
    border-color: #3b82f6;
    background: #eff6ff;
  }

  .btn-icon:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .btn-icon.btn-danger {
    color: #dc2626;
  }

  .btn-icon.btn-danger:hover {
    color: white;
    background: #dc2626;
    border-color: #dc2626;
  }

  .edit-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .form-input {
    padding: 0.75rem;
    border: 1px solid #d1d5db;
    border-radius: 0.5rem;
    font-size: 0.875rem;
    font-family: inherit;
  }

  .form-input:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    color: #374151;
    font-size: 0.875rem;
  }

  .checkbox-label input {
    width: 1rem;
    height: 1rem;
    cursor: pointer;
  }

  .form-buttons {
    display: flex;
    gap: 0.5rem;
  }

  .btn-save,
  .btn-cancel {
    flex: 1;
    padding: 0.75rem;
    border: none;
    border-radius: 0.5rem;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .btn-save {
    background: #10b981;
    color: white;
  }

  .btn-save:hover {
    background: #059669;
  }

  .btn-cancel {
    background: #f3f4f6;
    color: #6b7280;
  }

  .btn-cancel:hover {
    background: #e5e7eb;
  }
`;

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:8000/api/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Erreur lors du chargement des utilisateurs');
      }

      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (user) => {
    setEditingId(user.id);
    setEditData({
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      phone: user.phone || '',
      is_active: user.is_active !== false
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const saveEdit = async (userId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(editData)
      });

      if (!response.ok) {
        throw new Error('Erreur lors de la mise à jour');
      }

      setEditingId(null);
      setEditData({});
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const getRoleDisplay = (role) => {
    const roleMap = {
      'coordinatrice': 'Coordinatrice',
      'apprenti': 'Apprenti',
      'tuteur_pedagogique': 'Tuteur pédagogique',
      'maitre_apprentissage': 'Maître d\'apprentissage',
      'intervenant': 'Intervenant',
      'rh_entreprise': 'RH Entreprise',
      'super_admin': 'Super Admin'
    };
    return roleMap[role] || role;
  };

  if (loading) return <div className="admin-page"><p>Chargement...</p></div>;

  return (
    <>
      <style>{styles}</style>
      <div className="admin-page">
      <div className="admin-header">
        <h1>Gestion des utilisateurs</h1>
        <button className="btn-add" onClick={() => setShowForm(true)}>
          <Plus size={20} /> Ajouter un utilisateur
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="users-grid">
        {users.map(user => (
          <div key={user.id} className="user-card">
            {editingId === user.id ? (
              <div className="edit-form">
                <input
                  type="text"
                  placeholder="Prénom"
                  value={editData.first_name}
                  onChange={(e) => setEditData({...editData, first_name: e.target.value})}
                  className="form-input"
                />
                <input
                  type="text"
                  placeholder="Nom"
                  value={editData.last_name}
                  onChange={(e) => setEditData({...editData, last_name: e.target.value})}
                  className="form-input"
                />
                <input
                  type="tel"
                  placeholder="Téléphone"
                  value={editData.phone}
                  onChange={(e) => setEditData({...editData, phone: e.target.value})}
                  className="form-input"
                />
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={editData.is_active}
                    onChange={(e) => setEditData({...editData, is_active: e.target.checked})}
                  />
                  Actif
                </label>
                <div className="form-buttons">
                  <button className="btn-save" onClick={() => saveEdit(user.id)}>
                    Enregistrer
                  </button>
                  <button className="btn-cancel" onClick={cancelEdit}>
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="user-info">
                  <h3>{user.full_name || `${user.first_name} ${user.last_name}`}</h3>
                  <p className="user-email">{user.email}</p>
                  <p className="user-role">{getRoleDisplay(user.role)}</p>
                  {user.phone && <p className="user-phone">{user.phone}</p>}
                  <p className={`user-status ${user.is_active ? 'active' : 'inactive'}`}>
                    {user.is_active ? 'Actif' : 'Inactif'}
                  </p>
                </div>
                <div className="user-actions">
                  <button
                    className="btn-icon"
                    onClick={() => startEdit(user)}
                    title="Modifier"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    className="btn-icon btn-danger"
                    title="Supprimer"
                    disabled
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      </div>
    </>
  );
}
