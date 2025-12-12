# Changelog - Implémentation des Journaux de Formation

**Date** : 2025-12-05
**Version** : 2.1.0
**Auteur** : Équipe SIGL

---

## 🎯 Résumé des changements

L'implémentation des journaux de formation a été complétée avec les fonctionnalités suivantes :

### ✅ Fonctionnalités ajoutées

1. **Gestion des établissements**
   - Création d'une table `etablissements` pour gérer les écoles/institutions
   - Chaque établissement peut avoir plusieurs promotions

2. **Lien Promotion ↔ Établissement**
   - Chaque promotion appartient maintenant à un établissement spécifique
   - Cascade de suppression : si un établissement est supprimé, ses promotions le sont aussi

3. **Lien Journal ↔ Promotion**
   - Chaque journal de formation est lié à une promotion
   - Un journal est propre à un établissement via sa promotion
   - Cascade de suppression : si une promotion est supprimée, ses journaux le sont aussi

4. **Deadline des journaux**
   - Chaque journal a une **date limite de modification** (`deadline`)
   - Une fois la deadline passée, les apprentis ne peuvent plus modifier le journal
   - La coordinatrice peut toujours modifier, même après la deadline

---

## 📁 Fichiers modifiés

### Backend

| Fichier | Type | Description |
|---------|------|-------------|
| `backend/app/db/sql_models.py` | Modèle | Ajout d'Etablissement, modification de Promotion et Journal |
| `backend/app/schemas/journal.py` | Schema | Ajout des champs `promotion_id` et `deadline` |
| `backend/app/services/journal_service.py` | Service | Logique de vérification de deadline |
| `backend/app/repositories/sql_repositories.py` | Repository | Mise à jour de la méthode `create()` |
| `backend/alembic/versions/001_*.py` | Migration | Script de migration SQL |
| `backend/scripts/run_migration.py` | Script | Script d'application de la migration |
| `backend/alembic.ini` | Config | Configuration Alembic |
| `backend/alembic/env.py` | Config | Environnement Alembic |

### Documentation

| Fichier | Description |
|---------|-------------|
| `backend/MIGRATION_JOURNAL_001.md` | Documentation complète de la migration |
| `CHANGELOG_JOURNAUX.md` | Ce fichier - Résumé des changements |

---

## 🗄️ Structure de la base de données

### Nouvelle table : `etablissements`

```
etablissements
├── id (PK)
├── name
├── address
├── city
├── postal_code
├── phone
├── email
├── created_at
└── updated_at
```

### Table modifiée : `promotions`

```
promotions
├── id (PK)
├── etablissement_id (FK → etablissements.id) [NOUVEAU]
├── name
├── year
├── description
├── created_at
└── updated_at
```

### Table modifiée : `journals_formation`

```
journals_formation
├── id (PK)
├── apprenti_id (FK → users.id)
├── promotion_id (FK → promotions.id) [NOUVEAU]
├── date
├── deadline [NOUVEAU]
├── description
├── hours
├── status
├── created_at
└── updated_at
```

---

## 🔐 Règles métier implémentées

### 1. Création d'un journal

```python
# Champs obligatoires
{
    "apprenti_id": int,
    "promotion_id": int,      # ← Nouveau
    "date": datetime,
    "deadline": datetime,     # ← Nouveau
    "description": str,
    "hours": int,
    "status": str
}
```

### 2. Modification d'un journal

| Rôle | Avant deadline | Après deadline |
|------|----------------|----------------|
| **Apprenti** | ✅ Peut modifier | ❌ Interdit |
| **Coordinatrice** | ✅ Peut modifier | ✅ Peut modifier |

### 3. Suppression d'un journal

| Rôle | Avant deadline | Après deadline |
|------|----------------|----------------|
| **Apprenti** | ✅ Peut supprimer | ❌ Interdit |
| **Coordinatrice** | ✅ Peut supprimer | ✅ Peut supprimer |

### 4. Modification de la deadline

- ✅ **Coordinatrice** : Peut modifier la deadline
- ❌ **Apprenti** : Ne peut PAS modifier la deadline

---

## 🚀 Comment utiliser

### Créer un journal avec deadline

```bash
POST /api/journals/
Content-Type: application/json
Authorization: Bearer <token>

{
  "apprenti_id": 8,
  "promotion_id": 1,
  "description": "Développement d'une API REST avec FastAPI",
  "hours": 8,
  "date": "2025-12-05T09:00:00Z",
  "deadline": "2025-12-12T23:59:59Z",
  "status": "draft"
}
```

### Récupérer les journaux

```bash
# Tous mes journaux (apprenti) ou journaux de mes apprentis (MA)
GET /api/journals/my-journals

# Journaux d'un apprenti spécifique
GET /api/journals/apprenti/{apprenti_id}

# Un journal spécifique
GET /api/journals/{journal_id}
```

### Modifier un journal

```bash
PUT /api/journals/{journal_id}
Content-Type: application/json
Authorization: Bearer <token>

{
  "description": "Mise à jour de la description",
  "hours": 7
}
```

**Réponse si deadline dépassée (pour un apprenti)** :
```json
{
  "detail": "Impossible de modifier ce journal : la date limite est dépassée"
}
```

---

## ⚙️ Installation / Migration

### 1. Récupérer les dernières modifications

```bash
cd /Users/guillaume/Docs/ESEO/Sigl/projet-sigl-v2
git pull
```

### 2. Appliquer la migration

```bash
docker compose exec backend python /app/scripts/run_migration.py
```

### 3. Redémarrer le backend

```bash
docker compose restart backend
```

### 4. Vérifier que tout fonctionne

```bash
# Vérifier l'API
curl http://localhost:8000/api/health

# Vérifier les données
docker compose exec postgres psql -U sigl_user -d sigl_db \
  -c "SELECT id, name FROM etablissements;"
```

---

## 📊 État actuel de la base de données

Après la migration, la base contient :

- **1 établissement** : ESEO (Angers)
- **1 promotion** : Cohorte SIGL 2025 (liée à ESEO)
- **4 journaux** : Tous liés à la promotion 2025 avec des deadlines calculées

```sql
-- Voir tous les établissements
SELECT * FROM etablissements;

-- Voir les promotions avec leurs établissements
SELECT p.id, p.name, p.year, e.name as etablissement
FROM promotions p
JOIN etablissements e ON p.etablissement_id = e.id;

-- Voir les journaux avec leurs promotions
SELECT j.id, j.description, j.deadline, p.name as promotion
FROM journals_formation j
JOIN promotions p ON j.promotion_id = p.id
LIMIT 5;
```

---

## 🧪 Tests effectués

### ✅ Tests passés

1. **Migration de la base de données** : OK
   - Table `etablissements` créée
   - Colonne `etablissement_id` ajoutée à `promotions`
   - Colonnes `promotion_id` et `deadline` ajoutées à `journals_formation`

2. **Données existantes migrées** : OK
   - Établissement par défaut créé (ESEO)
   - Promotion liée à l'établissement
   - Journaux existants liés à la promotion
   - Deadlines calculées automatiquement (+7 jours)

3. **Backend redémarré** : OK
   - Pas d'erreur de syntaxe
   - API accessible
   - Modèles chargés correctement

4. **Base de données cohérente** : OK
   - Foreign keys fonctionnelles
   - Index créés
   - Données consultables

---

## ⚠️ Points d'attention pour l'équipe

### 1. Frontend à mettre à jour

Les formulaires de création/édition de journaux doivent maintenant inclure :
- **promotion_id** : Liste déroulante des promotions disponibles
- **deadline** : Sélecteur de date/heure

### 2. Gestion des deadlines côté UI

Suggestions d'UX :
- Afficher un **badge** indiquant si le journal est modifiable ou non
- Désactiver le bouton "Éditer" si la deadline est dépassée (pour les apprentis)
- Afficher un **compte à rebours** jusqu'à la deadline
- Colorer en rouge les journaux dont la deadline est proche

### 3. API Swagger/OpenAPI

La documentation est automatiquement mise à jour :
- http://localhost:8000/docs

### 4. Tests unitaires

À ajouter (recommandé) :
```python
# backend/tests/test_journal_service.py
def test_cannot_edit_journal_after_deadline():
    # Créer un journal avec deadline passée
    # Tenter de le modifier en tant qu'apprenti
    # Vérifier que PermissionError est levée
```

---

## 🔄 Prochaines étapes suggérées

### Court terme

1. **Mettre à jour le frontend** pour gérer les nouveaux champs
2. **Ajouter des tests unitaires** pour la logique de deadline
3. **Ajouter des endpoints** pour gérer les établissements (CRUD)
4. **Ajouter une page d'administration** des promotions et établissements

### Moyen terme

1. **Notifications par email** avant expiration de la deadline
2. **Dashboard** montrant les journaux en retard
3. **Export PDF** des journaux par promotion
4. **Statistiques** par établissement et promotion

### Long terme

1. **Multi-établissements** : Permettre à plusieurs écoles d'utiliser la plateforme
2. **Templates de journaux** : Modèles pré-remplis selon la promotion
3. **Workflow d'approbation** : MA valide → Tuteur valide → Coordinatrice approuve

---

## 📞 Support

Pour toute question ou problème :

1. Consulter [MIGRATION_JOURNAL_001.md](backend/MIGRATION_JOURNAL_001.md) pour les détails techniques
2. Vérifier les logs : `docker compose logs backend --tail=50`
3. Contacter l'équipe de développement SIGL

---

## 📜 Historique des versions

| Version | Date | Description |
|---------|------|-------------|
| 2.1.0 | 2025-12-05 | Ajout établissements, promotions, deadlines journaux |
| 2.0.0 | 2025-11-20 | Migration MongoDB → PostgreSQL |
| 1.0.0 | 2025-11-07 | Version initiale |

---

**Projet SIGL v2** - Plateforme de Gestion de l'Alternance
© 2025 ESEO
