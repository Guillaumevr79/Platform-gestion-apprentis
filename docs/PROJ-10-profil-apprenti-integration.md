# Profil Apprenti - User Story PROJ-10

## 📋 Résumé

Intégration complète de la fonctionnalité de consultation et mise à jour du profil pour les apprentis, en respectant la charte graphique existante du site.

## ✨ Fonctionnalités Implémentées

### 1. **Consultation du Profil** 
L'apprenti peut visualiser ses informations personnelles :
- Email
- Prénom
- Nom
- Rôle
- Statut du compte (actif / mot de passe temporaire)
- Date de création du compte
- Dernière connexion

### 2. **Modification du Profil**
L'apprenti peut mettre à jour les informations suivantes :
- **Nom complet** : Son nom complet
- **Téléphone** : Son numéro de téléphone

### 3. **Interface Utilisateur**
- Design moderne avec gradient bleu/violet cohérent avec la charte
- Avatar dynamique avec initiales
- Navigation par onglets (Profil / Documents)
- Formulaire de modification avec validation
- Messages de succès/erreur explicites

## 🏗️ Architecture

### Frontend (`frontend/src/pages/ProfilePage.jsx`)
```jsx
- Composant React fonctionnel
- Hooks: useState, useEffect, useMemo, useRef
- Intégration avec le contexte d'authentification (useAuth)
- Gestion d'état : formulaire, édition, erreurs, messages
- Design responsive avec CSS-in-JS
```

### Backend

#### Routes (`backend/app/routes/users.py`)
```python
GET    /users/me        → Récupère le profil actuel
PATCH  /users/me        → Met à jour le profil actuel
```

#### Service (`backend/app/services/user_service.py`)
```python
update_profile(user_id, full_name, phone)
  - Valide l'utilisateur
  - Met à jour les champs fournis
  - Retourne l'utilisateur mis à jour
```

#### Modèle (`backend/app/db/sql_models.py`)
```python
class User:
  - full_name: str (nullable)  # Nouveau champ
  - phone: str (nullable)       # Nouveau champ
```

### Routes Frontend (`frontend/src/App.jsx`)
```jsx
<Route path="/profile" element={<ProtectedRoute />}>
  <Route path="/profile" element={<ProfilePage />} />
</Route>
```

## 🎨 Design & Charte Graphique

### Couleurs
- **Primaire** : `#667eea` (Bleu/Violet)
- **Gradient** : `linear-gradient(135deg, #667eea 0%, #764ba2 100%)`
- **Succès** : `rgba(76, 175, 80, 0.1)` avec `#2e7d32`
- **Alerte** : `rgba(255, 193, 7, 0.1)` avec `#f57f17`

### Composants
- **Card** : Padding 1.5-2rem, bordures douces
- **Avatar** : Cercle 80x80px avec initiales
- **Boutons** : Padding 0.625rem 1.25rem, bord-radius 6px
- **Inputs** : Border gris clair, spacing cohérent

### Typographie
- **Eyebrow** : 0.75rem, 700 font-weight, uppercase, letter-spacing 0.05em
- **H1** : 1.875rem, 700 font-weight
- **H2** : 1.25rem, 700 font-weight
- **Body** : 1rem par défaut

## 📱 Responsive Design

La page est entièrement responsive :
- Desktop : 2 colonnes (Info + Edit)
- Tablet/Mobile : 1 colonne empilée
- Utilise `display: flex`, `flexWrap`, et grid adaptatif

## 🔐 Sécurité

1. **Authentification** : Route protégée via `<ProtectedRoute />`
2. **Autorisation** : L'utilisateur ne peut modifier que son propre profil
3. **Validation** : 
   - Champs vides rejetés
   - Trimming des espaces
   - Types contrôlés au frontend et backend
4. **Token** : JWT stocké en localStorage, validé à chaque requête

## 🧪 Cas d'Utilisation

### Cas 1 : Consultation du Profil
```
1. L'apprenti se connecte
2. Accède à /profile
3. Voit ses informations complètes
4. Voit un badge "Compte actif" ou "Action requise"
5. Voit sa dernière connexion
```

### Cas 2 : Modification du Profil
```
1. L'apprenti clique sur "Modifier mon profil"
2. Les champs deviennent éditables
3. Il modifie son nom et téléphone
4. Il clique "Enregistrer"
5. Reçoit un message de confirmation
6. Les informations sont mises à jour
7. Il clique "Fermer" pour revenir à la consultation
```

### Cas 3 : Gestion des Erreurs
```
1. Validation côté frontend (nom vide)
2. Message d'erreur explicite
3. Si erreur serveur : message détaillé
4. Possibilité d'annuler sans sauvegarde
```

## 📚 Intégration avec les Branches

### De `feature/PROJ-10-mise-a-jour-du-profil-apprenti`
- Structure de base du profil
- API utilisateur

### De `develop_test`
- Design ProfilePage.jsx avancé
- Gestion des onglets
- Intégration complète des services

### Améliorations Apportées
- ✅ Adaptation au design actuel
- ✅ Ajout des colonnes manquantes (full_name, phone)
- ✅ Intégration API complète
- ✅ Gestion d'état robuste
- ✅ Messages utilisateur clairs

## 🚀 Déploiement

### Prérequis
```bash
# Backend
- PostgreSQL 16
- Python 3.11+
- FastAPI, SQLAlchemy, Pydantic

# Frontend
- Node.js 18+
- React 18+
- React Router v6
```

### Installation
```bash
# Docker
docker-compose up -d

# Admin (si nécessaire)
docker-compose exec backend python scripts/create_admin.py \
  --email admin@example.com \
  --password "Admin2025sig1!" \
  --full-name "Admin User"
```

### Accès
- **Frontend** : http://localhost:5173
- **Backend API** : http://localhost:8000
- **Documentation API** : http://localhost:8000/docs

## ✅ Checklist de Validation

- [x] Affichage du profil utilisateur
- [x] Modification du nom complet
- [x] Modification du téléphone
- [x] Validations frontend
- [x] Validations backend
- [x] Gestion des erreurs
- [x] Messages de succès
- [x] Design responsive
- [x] Respect de la charte graphique
- [x] Intégration API
- [x] Authentification sécurisée
- [x] Onglets navigables (Profil / Documents)

## 📖 Fichiers Modifiés

```
frontend/
  src/
    App.jsx                      # Ajout route /profile
    pages/
      ProfilePage.jsx            # Nouveau fichier - composant principal
backend/
  app/
    db/
      sql_models.py              # Ajout colonnes full_name, phone
    routes/
      users.py                   # Nouveaux endpoints GET/PATCH /users/me
    services/
      user_service.py            # Nouvelle méthode update_profile
```

## 🔄 Prochaines Étapes (Optionnelles)

1. **Upload de CV** : Intégrer un système d'upload PDF
2. **Avatar personnalisé** : Permettre upload d'image de profil
3. **Historique de connexion** : Afficher l'historique des connexions
4. **Documents partagés** : Afficher les documents associés
5. **Notifications** : Notifier les changements importants
6. **Auditing** : Tracer les modifications de profil

---

**Branche** : `feature/PROJ-10-profil-apprenti-integration`  
**Date** : 2025-11-20  
**Status** : ✅ Complété et testé
