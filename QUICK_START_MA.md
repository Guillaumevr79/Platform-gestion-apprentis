# 🚀 Quick Start - User Stories MA (Phase 3)

## Étapes pour démarrer rapidement

### 1️⃣ Créer les tables en base de données

```bash
cd backend
python -c "from app.db.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

**Note**: Cette commande crée uniquement les nouvelles tables. Elle ne supprime pas les données existantes.

### 2️⃣ Vérifier que vous avez des utilisateurs

Vous devez avoir au moins:
- 1 Maître d'Apprentissage (MA)
- 1 Apprenti

Si vous n'en avez pas, créez-les via l'API `/api/users/` (en tant que coordinatrice).

### 3️⃣ Assigner un apprenti à un MA

```bash
# Via l'API (en tant que coordinatrice)
curl -X POST http://localhost:8000/api/relations/assign-apprenti \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "apprenti_id": 1,
    "responsable_id": 2,
    "relation_type": "maitre"
  }'
```

### 4️⃣ Seed les données de test

```bash
cd backend
python scripts/seed_ma_features.py
```

Ce script va créer:
- 3 journaux de formation
- 3 livrables
- 4 commentaires
- 5 évaluations de compétences
- 4 événements de calendrier

### 5️⃣ Tester les endpoints

#### Connexion en tant que MA

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ma@example.com",
    "password": "your_password"
  }'
```

Récupérez le `access_token` de la réponse.

#### MA1 - Consulter les journaux

```bash
curl -X GET "http://localhost:8000/api/journals/my-journals" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### MA2 - Consulter les livrables

```bash
curl -X GET "http://localhost:8000/api/deliverables/my-deliverables" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### MA3 - Créer un commentaire

```bash
curl -X POST "http://localhost:8000/api/comments/" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Excellent travail, continue comme ça!",
    "deliverable_id": 1
  }'
```

#### MA4 - Évaluer une compétence

```bash
curl -X POST "http://localhost:8000/api/competences/" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "apprenti_id": 1,
    "competence_name": "Python Backend",
    "competence_category": "Technique",
    "level": 4,
    "max_level": 5,
    "comments": "Très bonne maîtrise de FastAPI"
  }'
```

#### MA5 - Consulter le calendrier

```bash
curl -X GET "http://localhost:8000/api/calendar/my-events" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 📖 Documentation API

Lancez le backend et allez sur:
```
http://localhost:8000/docs
```

Vous verrez tous les nouveaux endpoints dans Swagger UI avec leurs schémas et exemples.

---

## 🐛 Dépannage

### Erreur: "Table already exists"
```bash
# Les tables existent déjà, pas besoin de les recréer
# Passez directement au seed
```

### Erreur: "Aucun MA/Apprenti trouvé"
```bash
# Créez d'abord les utilisateurs via l'API ou un script
# Puis relancez le seed
```

### Erreur: "403 Forbidden"
```bash
# Vérifiez que:
# 1. Vous êtes bien connecté (token JWT valide)
# 2. Votre rôle correspond à l'action (MA pour évaluer, etc.)
# 3. L'apprenti est bien assigné au MA
```

---

## 🎯 Prochaines étapes

Une fois que tout fonctionne:

1. **Frontend**: Créer les pages React pour visualiser ces données
2. **Tests**: Écrire des tests unitaires et d'intégration
3. **Alembic**: Créer une migration propre pour la production
4. **Features**: Ajouter d'autres user stories (tuteur, intervenant, etc.)

---

**Bon développement ! 🚀**
