# 📊 Schéma de Base de Données - Phase 3 (MA Stories)

## Nouvelles Tables Créées

### 1. journals_formation (MA1)

**Description**: Journaux de formation des apprentis

| Colonne | Type | Contraintes | Description |
|---------|------|-------------|-------------|
| id | Integer | PRIMARY KEY | Identifiant unique |
| apprenti_id | Integer | FOREIGN KEY → users.id, NOT NULL | Apprenti propriétaire |
| date | DateTime | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Date de l'entrée |
| description | String(2000) | NOT NULL | Description de l'activité |
| hours | Integer | NOT NULL | Nombre d'heures travaillées |
| status | String(50) | NOT NULL, DEFAULT 'draft' | État: draft, submitted, validated |
| created_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de création |
| updated_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de mise à jour |

**Relations**:
- `apprenti_id` → `users.id` (CASCADE DELETE)
- One-to-Many avec `comments` (journal peut avoir plusieurs commentaires)

**Index**:
- PRIMARY KEY sur `id`
- INDEX sur `apprenti_id`
- INDEX sur `date`

---

### 2. deliverables (MA2)

**Description**: Livrables soumis par les apprentis

| Colonne | Type | Contraintes | Description |
|---------|------|-------------|-------------|
| id | Integer | PRIMARY KEY | Identifiant unique |
| apprenti_id | Integer | FOREIGN KEY → users.id, NOT NULL | Apprenti propriétaire |
| title | String(500) | NOT NULL | Titre du livrable |
| description | String(2000) | NULL | Description détaillée |
| file_url | String(1000) | NULL | URL du fichier |
| file_name | String(255) | NULL | Nom du fichier |
| file_type | String(50) | NULL | Type de fichier (pdf, docx, etc.) |
| status | String(50) | NOT NULL, DEFAULT 'submitted' | État: submitted, reviewed, approved, rejected |
| submitted_date | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de soumission |
| reviewed_date | DateTime | NULL | Date de révision par MA |
| created_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de création |
| updated_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de mise à jour |

**Relations**:
- `apprenti_id` → `users.id` (CASCADE DELETE)
- One-to-Many avec `comments` (livrable peut avoir plusieurs commentaires)

**Index**:
- PRIMARY KEY sur `id`
- INDEX sur `apprenti_id`
- INDEX sur `status`

---

### 3. comments (MA3)

**Description**: Commentaires sur journaux ou livrables

| Colonne | Type | Contraintes | Description |
|---------|------|-------------|-------------|
| id | Integer | PRIMARY KEY | Identifiant unique |
| author_id | Integer | FOREIGN KEY → users.id, NOT NULL | Auteur du commentaire |
| content | String(2000) | NOT NULL | Contenu du commentaire |
| journal_id | Integer | FOREIGN KEY → journals_formation.id, NULL | Journal commenté (si applicable) |
| deliverable_id | Integer | FOREIGN KEY → deliverables.id, NULL | Livrable commenté (si applicable) |
| created_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de création |
| updated_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de mise à jour |

**Contraintes**:
- Au moins un de `journal_id` ou `deliverable_id` doit être non NULL

**Relations**:
- `author_id` → `users.id` (CASCADE DELETE)
- `journal_id` → `journals_formation.id` (CASCADE DELETE)
- `deliverable_id` → `deliverables.id` (CASCADE DELETE)

**Index**:
- PRIMARY KEY sur `id`
- INDEX sur `author_id`
- INDEX sur `journal_id`
- INDEX sur `deliverable_id`

---

### 4. competence_grids (MA4)

**Description**: Grille d'évaluation des compétences

| Colonne | Type | Contraintes | Description |
|---------|------|-------------|-------------|
| id | Integer | PRIMARY KEY | Identifiant unique |
| apprenti_id | Integer | FOREIGN KEY → users.id, NOT NULL | Apprenti évalué |
| evaluator_id | Integer | FOREIGN KEY → users.id, NULL | Évaluateur (MA) |
| competence_name | String(500) | NOT NULL | Nom de la compétence |
| competence_category | String(255) | NULL | Catégorie (Technique, Comportemental, etc.) |
| level | Integer | NOT NULL | Niveau atteint (1-10) |
| max_level | Integer | NOT NULL, DEFAULT 5 | Niveau maximum de l'échelle |
| comments | String(2000) | NULL | Commentaires de l'évaluateur |
| evaluation_date | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de l'évaluation |
| created_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de création |
| updated_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de mise à jour |

**Relations**:
- `apprenti_id` → `users.id` (CASCADE DELETE)
- `evaluator_id` → `users.id` (SET NULL)

**Index**:
- PRIMARY KEY sur `id`
- INDEX sur `apprenti_id`
- INDEX sur `evaluator_id`
- INDEX sur `evaluation_date`

---

### 5. school_calendar (MA5)

**Description**: Calendrier des événements école

| Colonne | Type | Contraintes | Description |
|---------|------|-------------|-------------|
| id | Integer | PRIMARY KEY | Identifiant unique |
| title | String(500) | NOT NULL | Titre de l'événement |
| description | String(2000) | NULL | Description détaillée |
| event_type | String(100) | NOT NULL | Type: course, exam, absence, holiday |
| start_date | DateTime | NOT NULL | Date/heure de début |
| end_date | DateTime | NOT NULL | Date/heure de fin |
| apprenti_id | Integer | FOREIGN KEY → users.id, NULL | Apprenti concerné (NULL = tous) |
| promotion_id | Integer | FOREIGN KEY → promotions.id, NULL | Promotion concernée |
| is_all_day | Boolean | NOT NULL, DEFAULT False | Événement sur toute la journée |
| location | String(500) | NULL | Lieu de l'événement |
| created_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de création |
| updated_at | DateTime | DEFAULT CURRENT_TIMESTAMP | Date de mise à jour |

**Relations**:
- `apprenti_id` → `users.id` (CASCADE DELETE)
- `promotion_id` → `promotions.id` (CASCADE DELETE)

**Index**:
- PRIMARY KEY sur `id`
- INDEX sur `start_date`
- INDEX sur `event_type`
- INDEX sur `apprenti_id`
- INDEX sur `promotion_id`

---

## Modifications des Tables Existantes

### journals_formation (existait déjà, enrichie)

**Ajouts**:
- Relation Many-to-One avec `comments`

### Table apprenti_responsable (existante, utilisée)

Utilisée pour vérifier les permissions MA ↔ Apprenti:

| Colonne | Type | Description |
|---------|------|-------------|
| apprenti_id | Integer | ID de l'apprenti |
| responsable_id | Integer | ID du responsable (MA, tuteur, RH) |
| relation_type | String(50) | Type: 'maitre', 'tuteur', 'rh' |
| created_at | DateTime | Date de création |

---

## Diagramme ERD (Simplifié)

```
users
  └─┬─ apprentis
    │
    ├─→ journals_formation
    │     └─→ comments (author: MA)
    │
    ├─→ deliverables
    │     └─→ comments (author: MA)
    │
    ├─→ competence_grids (evaluator: MA)
    │
    └─→ school_calendar (apprenti_id nullable)

apprenti_responsable (relation MA ↔ Apprenti)
  ├─ apprenti_id → users
  └─ responsable_id → users (MA)
```

---

## Scripts SQL pour Création

### Créer toutes les tables (via SQLAlchemy):

```python
from app.db.database import Base, engine
Base.metadata.create_all(bind=engine)
```

### Vérifier les tables créées:

```sql
-- PostgreSQL
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';
```

---

## Migration Alembic (TODO)

Pour générer une migration Alembic propre:

```bash
cd backend
alembic revision --autogenerate -m "Add MA user stories tables (journals, deliverables, comments, competences, calendar)"
alembic upgrade head
```

---

## Statistiques

- **5 nouvelles tables** créées
- **3 tables existantes** enrichies (relations)
- **~40 colonnes** ajoutées au total
- **10+ foreign keys** pour garantir l'intégrité référentielle
- **15+ index** pour optimiser les performances

---

## Notes de Performance

### Index recommandés (déjà créés par SQLAlchemy):

- `journals_formation`: `apprenti_id`, `date`, `status`
- `deliverables`: `apprenti_id`, `status`, `submitted_date`
- `comments`: `journal_id`, `deliverable_id`, `author_id`
- `competence_grids`: `apprenti_id`, `evaluator_id`
- `school_calendar`: `start_date`, `event_type`, `apprenti_id`

### Requêtes optimisées:

```sql
-- Journaux d'un MA (via relation apprenti_responsable)
SELECT j.* 
FROM journals_formation j
INNER JOIN apprenti_responsable ar ON j.apprenti_id = ar.apprenti_id
WHERE ar.responsable_id = :ma_id 
  AND ar.relation_type = 'maitre'
ORDER BY j.date DESC;

-- Livrables non reviewés
SELECT * FROM deliverables
WHERE status = 'submitted'
ORDER BY submitted_date ASC;

-- Compétences moyennes d'un apprenti
SELECT 
  competence_category,
  AVG(level) as avg_level,
  COUNT(*) as total
FROM competence_grids
WHERE apprenti_id = :apprenti_id
GROUP BY competence_category;
```

---

**Date de création**: 18 novembre 2025  
**Version du schéma**: 3.0 (Phase 3)
