# Architecture des Rôles : COORDINATRICE vs SUPER_ADMIN

## 🎯 Vue d'ensemble

Le système dispose de **2 rôles d'administration distincts** avec des fonctionnalités différentes :

### 👩‍💼 COORDINATRICE (ancien "admin")
**Rôle :** Coordinatrice d'apprentissage dans un établissement
**Accès :** Routes `/admin/*`
**Pages frontend :** `/admin/etablissements`, `/admin/promotions`, `/admin/journaux`

#### Fonctionnalités complètes :
✅ **CRUD complet** sur établissements (créer, lire, modifier, supprimer)
✅ **CRUD complet** sur promotions
✅ **CRUD complet** sur journaux/templates
✅ Gestion des périodes
✅ Toutes les fonctionnalités existantes préservées

#### Fichiers :
- Backend : `backend/app/routes/admin.py`
- Frontend : 
  - `frontend/src/pages/AdminEtablissementsPage.jsx`
  - `frontend/src/pages/AdminPromotionsPage.jsx`
  - `frontend/src/pages/AdminJournalsPage.jsx`
- API client : `frontend/src/api/admin.js`

---

### 👑 SUPER_ADMIN (nouveau rôle)
**Rôle :** Super administrateur du site complet
**Accès :** Routes `/super-admin/*`
**Pages frontend :** `/super-admin`

#### Fonctionnalités avancées :
✅ **Gestion avancée des établissements** :
  - Archiver/désarchiver des établissements
  - Voir les établissements archivés
  - CRUD complet sur établissements

✅ **Gestion des coordinatrices** :
  - Lister toutes les coordinatrices
  - Assigner des établissements aux coordinatrices
  - Retirer des établissements assignés
  - Voir les assignations actuelles

✅ **Vision globale du système**

#### Fichiers :
- Backend : `backend/app/routes/super_admin.py`
- Frontend : 
  - `frontend/src/pages/SuperAdminPage.jsx` (avec onglets)
- API client : `frontend/src/api/superAdmin.js`

---

## 🔄 Différences clés

| Fonctionnalité | COORDINATRICE | SUPER_ADMIN |
|----------------|---------------|-------------|
| Créer établissements | ✅ | ✅ |
| Modifier établissements | ✅ | ✅ |
| Supprimer établissements | ✅ | ✅ |
| **Archiver établissements** | ❌ | ✅ |
| **Assigner établissements à coordinatrices** | ❌ | ✅ |
| Gérer promotions | ✅ | ❌ (pas implémenté) |
| Gérer journaux | ✅ | ❌ (pas implémenté) |

---

## 🗄️ Base de données

### Table `coordinatrice_etablissement` (many-to-many)
```sql
CREATE TABLE coordinatrice_etablissement (
    coordinatrice_id INTEGER REFERENCES users(id),
    etablissement_id INTEGER REFERENCES etablissements(id),
    PRIMARY KEY (coordinatrice_id, etablissement_id)
);
```

### Colonne `archived` sur établissements
```sql
ALTER TABLE etablissements ADD COLUMN archived BOOLEAN DEFAULT FALSE;
```

### Enum UserRole
```python
class UserRole(str, Enum):
    COORDINATRICE = "COORDINATRICE"
    SUPER_ADMIN = "SUPER_ADMIN"
    # ... autres rôles
```

---

## 🔐 Authentification

### Compte Super Admin créé :
- **Email :** admin@sigl.com
- **Mot de passe :** admin123
- **ID :** 13
- **Rôle :** SUPER_ADMIN

### Créer d'autres super admins :
```bash
cd backend
bin/python3 scripts/create_super_admin.py
```

---

## 🌐 Routes API

### Routes Coordinatrice (`/admin/*`)
```
GET    /admin/etablissements
POST   /admin/etablissements
GET    /admin/etablissements/{id}
PUT    /admin/etablissements/{id}
DELETE /admin/etablissements/{id}

GET    /admin/promotions
POST   /admin/promotions
# ... etc
```

### Routes Super Admin (`/super-admin/*`)
```
GET    /super-admin/etablissements
POST   /super-admin/etablissements
PUT    /super-admin/etablissements/{id}
DELETE /super-admin/etablissements/{id}
POST   /super-admin/etablissements/{id}/archive
POST   /super-admin/etablissements/{id}/unarchive

GET    /super-admin/coordinatrices
POST   /super-admin/coordinatrices/{id}/assign-etablissement
DELETE /super-admin/coordinatrices/{id}/unassign-etablissement/{etab_id}
GET    /super-admin/coordinatrices/{id}/etablissements
```

---

## 🎨 Navigation Frontend

### Navbar (basée sur le rôle) :
```jsx
// Pour COORDINATRICE
<Link to="/admin/etablissements">Établissements</Link>
<Link to="/admin/promotions">Promotions</Link>
<Link to="/admin/journaux">Journaux</Link>

// Pour SUPER_ADMIN
<Link to="/super-admin">Administration</Link>
```

### Routes protégées :
```jsx
// App.jsx
<Route path="/admin/*" element={<ProtectedRoute allowedRoles={['COORDINATRICE']} />} />
<Route path="/super-admin" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />} />
```

---

## ✅ Status actuel

- ✅ Backend : Routes admin restaurées avec CRUD complet
- ✅ Backend : Routes super-admin créées avec fonctionnalités avancées
- ✅ Frontend : Page admin restaurée avec formulaires CRUD
- ✅ Frontend : Page super-admin créée avec onglets
- ✅ Base de données : Migrations appliquées
- ✅ Super admin créé : admin@sigl.com / admin123
- ✅ Styles CSS modernisés
- ✅ Séparation claire des rôles

---

## 🚀 Prochaines étapes possibles

1. Ajouter des restrictions plus fines (ex: coordinatrice ne peut modifier que ses établissements assignés)
2. Dashboard super-admin avec statistiques globales
3. Logs d'audit pour les actions super-admin
4. Notifications par email lors des assignations
