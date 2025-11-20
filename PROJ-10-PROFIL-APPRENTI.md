# 🎯 PROJ-10 : Mise à Jour du Profil Apprenti

## 📝 User Story

**En tant qu'apprenti**, je veux pouvoir :
1. ✅ **Consulter mon profil** : Voir mes informations personnelles
2. ✅ **Modifier mes informations** : Mettre à jour mon nom complet et téléphone
3. ✅ **Voir mon statut** : Savoir si mon compte est actif ou en attente

## 🚀 Accès à la Fonctionnalité

### URL
```
http://localhost:5173/profile
```

### Prérequis
- Être connecté comme apprenti ou utilisateur quelconque
- Accès à la page protégée `/profile`

## 📚 Architecture Implémentée

### Frontend
| Fichier | Rôle |
|---------|------|
| `frontend/src/pages/ProfilePage.jsx` | Composant principal avec interface de profil |
| `frontend/src/App.jsx` | Routes et navigation |
| `frontend/src/api/users.js` | Appels API utilisateur |
| `frontend/src/context/AuthContext.jsx` | Gestion auth et profil |

### Backend
| Fichier | Rôle |
|---------|------|
| `backend/app/routes/users.py` | Endpoints GET/PATCH /users/me |
| `backend/app/services/user_service.py` | Logique métier `update_profile()` |
| `backend/app/db/sql_models.py` | Modèle User avec full_name, phone |

## 🎨 Fonctionnalités UI/UX

### Hero Section
```
┌─────────────────────────────────────────────┐
│ [Avatar]  Mon profil                  [Btn] │
│           Jean Dupont                       │
│           Apprenant                         │
│                                    Dernière│
│                               connexion ... │
└─────────────────────────────────────────────┘
```

### Infos & Édition
```
═══════════════════════════════════════════════
│ INFORMATIONS          │ ÉDITION              │
│ Email: admin@...      │ ☐ Nom complet       │
│ Prénom: Admin         │ ☐ Téléphone         │
│ Nom: User             │                      │
│ Rôle: Coordinatrice   │ [Enregistrer] [Annul]
│ ...                   │                      │
└───────────────────────┴──────────────────────┘
```

### Onglets
- **Profil** : Informations personnelles + édition
- **Documents** : Documents partagés (à venir)

## 🔑 Endpoints API

### 1. Récupérer le profil
```bash
GET /api/users/me
Authorization: Bearer <token>

Response:
{
  "id": 1,
  "email": "admin@example.com",
  "first_name": "Admin",
  "last_name": "User",
  "full_name": "Admin User",
  "phone": "+33612345678",
  "role": "coordinatrice",
  "is_temp_password": false,
  "is_active": true,
  "created_at": "2025-11-20T13:16:53.723619",
  "last_login_at": "2025-11-20T14:30:00.000000"
}
```

### 2. Mettre à jour le profil
```bash
PATCH /api/users/me
Authorization: Bearer <token>
Content-Type: application/json

Body:
{
  "full_name": "Jean Dupont",
  "phone": "+33 6 12 34 56 78"
}

Response: (même structure que GET)
```

## 🧪 Tests Manuel

### Test 1 : Affichage du Profil
```
1. Se connecter avec admin@example.com / Admin2025sig1!
2. Aller à http://localhost:5173/profile
3. Vérifier : infos affichées correctement
4. Vérifier : avatar avec initiales
5. Vérifier : dernier login affiché
```

### Test 2 : Modification du Profil
```
1. Cliquer "Modifier mon profil"
2. Changer le nom complet : "Mon Nouveau Nom"
3. Changer le téléphone : "+33 6 99 99 99 99"
4. Cliquer "Enregistrer"
5. Vérifier : message de succès
6. Vérifier : les données sont persistées
7. Rafraîchir la page : données toujours là
```

### Test 3 : Validation
```
1. Cliquer "Modifier"
2. Vider le nom complet
3. Cliquer "Enregistrer"
4. Vérifier : message d'erreur "Le nom complet est requis"
5. Entrer une valeur
6. Cliquer "Enregistrer"
7. Vérifier : succès
```

### Test 4 : Annulation
```
1. Cliquer "Modifier"
2. Modifier les champs
3. Cliquer "Annuler"
4. Vérifier : retour à l'affichage (données non modifiées)
```

## 💻 Commandes Utiles

### Accéder à l'API docs
```bash
http://localhost:8000/docs
```

### Tester un endpoint
```bash
curl -X PATCH http://localhost:8000/api/users/me \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Jean Dupont","phone":"+33612345678"}'
```

### Voir les logs
```bash
docker-compose logs -f backend
```

### Accéder à la base de données
```bash
docker-compose exec postgres psql -U sigl_user -d sigl_db
```

## 📊 Schéma Base de Données

### Table `users`
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  full_name VARCHAR(500),           -- ✨ NOUVEAU
  phone VARCHAR(20),                 -- ✨ NOUVEAU
  hashed_password VARCHAR(255) NOT NULL,
  role userrole NOT NULL,
  is_temp_password BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

## 🔒 Sécurité

✅ **Protections Implémentées :**
- Authentification JWT requise
- Autorisation : utilisateur ne modifie que son profil
- Validation des entrées côté frontend et backend
- CORS configuré correctement
- Passwords hachés
- Tokens révocables

## 🎯 Critères d'Acceptation

- [x] L'apprenti peut accéder à sa page de profil
- [x] Les informations personnelles sont affichées
- [x] L'apprenti peut modifier son nom complet
- [x] L'apprenti peut modifier son téléphone
- [x] Les modifications sont persistées en base
- [x] Messages de confirmation/erreur affichés
- [x] Design cohérent avec l'application
- [x] Page responsive (mobile, tablet, desktop)
- [x] Sécurité : authentification vérifiée

## 🔄 État du Déploiement

**Branche :** `feature/PROJ-10-profil-apprenti-integration`

**Status :**
- ✅ Développement terminé
- ✅ Tests manuels passés
- ✅ Prêt pour intégration dans develop

**Commits :**
1. `feat(PROJ-10): intégration de la mise à jour du profil apprenti avec design moderne`
2. `docs(PROJ-10): documentation complète de l'intégration du profil apprenti`

## 📞 Support

Pour toute question :
- Consulter `docs/PROJ-10-profil-apprenti-integration.md`
- Vérifier les logs : `docker-compose logs backend`
- Tester l'API : `http://localhost:8000/docs`

---

**Date** : 2025-11-20  
**Intégrée depuis** : `feature/PROJ-10-mise-a-jour-du-profil-apprenti` + `develop_test`  
**État** : ✅ Production Ready
