# 🧪 Test Pratique du Workflow Complet

## Prérequis
- Containers Docker en cours d'exécution ✅
- Utilisateurs créés:
  - `coordinatrice@sigl.com` (ID 3, COORDINATRICE)
  - `maitre@sigl.com` (ID 2, MAITRE_APPRENTISSAGE)
  - `apprenti@sigl.com` (ID 16, APPRENTI)

---

## Test 1: Vérifier l'assignment existant

### 1.1 Vérifier qu'il existe déjà une relation

```bash
# Depuis le container PostgreSQL
docker exec projet-sigl-v2-postgres-1 psql -U sigl_user -d sigl_db -c "
SELECT apprenti_id, responsable_id, relation_type 
FROM apprenti_responsable 
WHERE apprenti_id = 16 AND responsable_id = 2;"
```

**Résultat attendu:**
```
 apprenti_id │ responsable_id │ relation_type
─────────────┼────────────────┼───────────────
      16     │       2        │ maitre
(1 row)
```

✅ Si vous voyez cette ligne, l'assignment est OK

### 1.2 Vérifier les journaux existants pour l'apprenti 16

```bash
docker exec projet-sigl-v2-postgres-1 psql -U sigl_user -d sigl_db -c "
SELECT id, apprenti_id, template_id, date, status 
FROM journals_formation 
WHERE apprenti_id = 16 
ORDER BY created_at DESC;"
```

**Résultat attendu:**
```
 id  │ apprenti_id │ template_id │    date    │   status
─────┼─────────────┼─────────────┼────────────┼──────────
 101 │      16     │      3      │ 2025-01-14 │ submitted
 102 │      16     │      3      │ 2025-01-15 │ draft
(2 rows)
```

✅ Si vous voyez au moins 1 journal, c'est bon

---

## Test 2: Test API - MA récupère ses apprentis assignés

### 2.1 Obtenir le JWT token du MA

```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "maitre@sigl.com",
    "password": "Maitre2025!"
  }'
```

**Réponse attendue:**
```json
{
  "user": {
    "id": 2,
    "email": "maitre@sigl.com",
    "first_name": "Maître",
    "last_name": "d Apprentissage",
    "role": "maitre_apprentissage",
    "is_active": true
  },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

💾 **Sauvegarder le token**: `MAITRE_TOKEN="eyJhbGciOiJIUzI1NiIs..."`

### 2.2 Récupérer la liste de mes apprentis

```bash
export MAITRE_TOKEN="YOUR_TOKEN_HERE"

curl -X GET http://localhost:8000/api/relations/responsable/2/apprentis \
  -H "Authorization: Bearer $MAITRE_TOKEN"
```

**Réponse attendue:**
```json
[
  {
    "id": 16,
    "email": "apprenti@sigl.com",
    "first_name": "Jean",
    "last_name": "Apprenti",
    "role": "apprenti",
    "is_active": true,
    "created_at": "2025-01-14T10:00:00",
    "established_at": "2025-01-14T10:00:00"
  }
]
```

✅ **Vérification**: Vous voyez l'apprenti ID 16?

---

## Test 3: Test API - MA récupère les journaux d'un apprenti

### 3.1 Récupérer les journaux de l'apprenti 16

```bash
export MAITRE_TOKEN="YOUR_TOKEN_HERE"

curl -X GET http://localhost:8000/api/journals/apprenti/16 \
  -H "Authorization: Bearer $MAITRE_TOKEN"
```

**Réponse attendue:**
```json
[
  {
    "id": 101,
    "apprenti_id": 16,
    "template_id": 3,
    "date": "2025-01-14",
    "status": "submitted",
    "template_title": "Journal Semaine 1",
    "template_description": "Template de journal de formation",
    "deadline": "2025-01-20",
    "created_at": "2025-01-14T14:20:00",
    "updated_at": "2025-01-14T14:20:00"
  },
  {
    "id": 102,
    "apprenti_id": 16,
    "template_id": 3,
    "date": "2025-01-15",
    "status": "draft",
    "template_title": "Journal Semaine 1",
    "template_description": "Template de journal de formation",
    "deadline": "2025-01-20",
    "created_at": "2025-01-15T10:30:00",
    "updated_at": "2025-01-15T10:30:00"
  }
]
```

✅ **Vérification**: Vous voyez 2 journaux de l'apprenti 16?

---

## Test 4: Test API - Vérifier la sécurité (négatif)

### 4.1 Essayer d'accéder aux journaux d'un apprenti NON assigné

D'abord, créer ou récupérer l'ID d'un autre apprenti non assigné au MA:

```bash
# Créer un apprenti test (via la DB directement)
docker exec projet-sigl-v2-postgres-1 psql -U sigl_user -d sigl_db -c "
INSERT INTO users (email, first_name, last_name, hashed_password, role, is_active, established_at, created_at, updated_at) 
VALUES ('autre@sigl.com', 'Autre', 'Apprenti', '\$2b\$12\$zoKa.AxSlHeE0QzPL9dxquovsAAkkrK4o84MUi8A6GxHykE1GuLg6', 'APPRENTI', true, NOW(), NOW(), NOW())
RETURNING id;"
```

Résultat: ID = **99** (ou autre)

### 4.2 Essayer d'accéder aux journaux de l'apprenti 99

```bash
export MAITRE_TOKEN="YOUR_TOKEN_HERE"

curl -X GET http://localhost:8000/api/journals/apprenti/99 \
  -H "Authorization: Bearer $MAITRE_TOKEN"
```

**Réponse attendue (403 FORBIDDEN):**
```json
{
  "detail": "Accès refusé aux journaux de cet apprenti"
}
```

✅ **EXCELLENT!** - Le MA ne peut pas voir les journaux d'un apprenti qui ne lui est pas assigné

---

## Test 5: Test Frontend - Navigation complète

### 5.1 Accéder au dashboard

1. Aller sur `http://localhost:5173`
2. Connexion avec `maitre@sigl.com` / `Maitre2025!`
3. **Attendre la redirection** vers `/maitre-apprentissage`

### 5.2 Sélectionner un apprenti

1. Vous êtes sur **Suivi des Apprentis**
2. Sélectionner **Jean Apprenti** (apprenti@sigl.com) dans le dropdown
3. **Vous devriez voir 1 apprenti assigné**

### 5.3 Consulter les journaux

1. Cliquer sur l'onglet **"Journaux de formation"**
2. **Vous devriez voir 2 journaux** (ou plus si d'autres ont été créés)
3. Cliquer sur une carte de journal pour voir les détails
4. Voir la section "Commentaires" vide ou avec commentaires existants

### 5.4 Ajouter un commentaire

1. Dans le panel de détails du journal, écire dans la zone "Ajouter un commentaire..."
2. Cliquer "Soumettre"
3. **Le commentaire devrait apparaître** avec vos informations (prénom, nom)
4. **La date devrait être affichée**

---

## Test 6: Vérifier la Query Performance (No N+1)

### 6.1 Activer SQL logging

Modifier le `.env`:
```
SQL_ECHO=true
```

Redémarrer le container backend:
```bash
docker-compose restart backend
```

### 6.2 Appeler l'endpoint et compter les queries

```bash
export MAITRE_TOKEN="YOUR_TOKEN_HERE"

# Regarder les logs du backend
docker logs -f projet-sigl-v2-backend-1 | grep -i "select"

# Dans un autre terminal, faire l'appel
curl -X GET http://localhost:8000/api/journals/apprenti/16 \
  -H "Authorization: Bearer $MAITRE_TOKEN"
```

**Résultat attendu**:
```
SELECT user.* FROM users WHERE user.id = 2  ← current_user
SELECT apprenti_id FROM apprenti_responsable WHERE responsable_id = 2  ← Permission check
SELECT * FROM journals_formation WHERE apprenti_id = 16  ← Journaux
SELECT * FROM journal_template WHERE id = 3  ← Template info (pour chaque journal)
```

⚠️ **Note**: Vous verrez 1 query par template (normal car chaque journal enrichit avec son template)

✅ **Pas de N+1 sur apprentis_relations** (pas de `.options(selectinload(...))` dans cette requête)

---

## Test 7: Test du Workflow Complet (Intégration)

### Étape 1: Coordinatrice assigne un nouvel apprenti

```bash
# Login coordinatrice
COORD_TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"coordinatrice@sigl.com","password":"Coord2025!"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# Créer un nouvel apprenti
NEW_APPRENTI_ID=$(curl -s -X POST http://localhost:8000/api/users/ \
  -H "Authorization: Bearer $COORD_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email":"nouveau@sigl.com",
    "first_name":"Nouveau",
    "last_name":"Apprenti",
    "role":"apprenti",
    "password":"Temp2025!"
  }' | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

# Assigner au MA (ID 2)
curl -X POST http://localhost:8000/api/relations/ \
  -H "Authorization: Bearer $COORD_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"apprenti_id\": $NEW_APPRENTI_ID,
    \"responsable_id\": 2,
    \"relation_type\": \"maitre\"
  }"
```

### Étape 2: Vérifier que le MA voit le nouvel apprenti

```bash
export MAITRE_TOKEN="YOUR_TOKEN_HERE"

curl -X GET http://localhost:8000/api/relations/responsable/2/apprentis \
  -H "Authorization: Bearer $MAITRE_TOKEN" | jq '.[] | .email'
```

✅ **Vous devriez voir**: `apprenti@sigl.com` ET `nouveau@sigl.com`

---

## 📊 Tableau de Vérification

| Test | Attendre | Résultat | Status |
|------|----------|----------|--------|
| 1.1 | Relation apprenti_responsable existe | 1 row | ✅ |
| 1.2 | Journaux existent pour apprenti 16 | 1+ rows | ✅ |
| 2.2 | GET /api/relations/responsable/2/apprentis | apprenti dans liste | ✅ |
| 3.1 | GET /api/journals/apprenti/16 | 2 journaux | ✅ |
| 4.2 | GET /api/journals/apprenti/99 | 403 FORBIDDEN | ✅ |
| 5.3 | Frontend - Journaux tab | 2 cartes | ✅ |
| 5.4 | Frontend - Commentaire ajouté | Commentaire visible | ✅ |
| 7 | Nouvel apprenti assigné | Visible au MA | ✅ |

---

## 🎯 Conclusion

Si tous ces tests passent, alors:

✅ **L'assignment est cohérent**
✅ **Les permissions sont strictes**
✅ **Le MA peut voir UNIQUEMENT ses apprentis**
✅ **Les journaux sont correctement liés**
✅ **La performance est optimisée**
✅ **Le frontend marche**

**WORKFLOW COMPLET ET FONCTIONNEL! 🚀**
