# Migration 001 : Établissements et Journaux de Formation

**Date** : 2025-12-05
**Auteur** : Équipe SIGL
**Status** : ✅ Appliquée

## 📋 Résumé

Cette migration ajoute la gestion des établissements et améliore le système de journaux de formation en ajoutant :
- Une table `etablissements` pour gérer les établissements scolaires
- Un lien entre `promotions` et `etablissements`
- Un lien entre `journals_formation` et `promotions`
- Une date limite (`deadline`) pour les journaux, empêchant les modifications après expiration

## 🎯 Objectifs

### Problème résolu
Les journaux de formation n'étaient pas liés aux promotions ni aux établissements, et il n'y avait aucun mécanisme pour empêcher les modifications après une certaine date.

### Solution
1. **Établissements** : Chaque promotion appartient maintenant à un établissement
2. **Promotions** : Les journaux sont liés à une promotion spécifique
3. **Deadlines** : Chaque journal a une date limite de modification

## 🔧 Changements techniques

### 1. Nouvelle table : `etablissements`

```sql
CREATE TABLE etablissements (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500),
    city VARCHAR(100),
    postal_code VARCHAR(10),
    phone VARCHAR(20),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Colonnes** :
- `id` : Identifiant unique
- `name` : Nom de l'établissement (ex: "ESEO")
- `address`, `city`, `postal_code` : Adresse complète
- `phone`, `email` : Coordonnées de contact
- `created_at`, `updated_at` : Horodatage

### 2. Modification de la table `promotions`

**Nouvelle colonne** :
```sql
ALTER TABLE promotions
ADD COLUMN etablissement_id INTEGER NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE;
```

**Index** :
```sql
CREATE INDEX idx_promotions_etablissement_id ON promotions(etablissement_id);
```

### 3. Modification de la table `journals_formation`

**Nouvelles colonnes** :
```sql
ALTER TABLE journals_formation
ADD COLUMN promotion_id INTEGER NOT NULL REFERENCES promotions(id) ON DELETE CASCADE;

ALTER TABLE journals_formation
ADD COLUMN deadline TIMESTAMP NOT NULL;
```

**Index** :
```sql
CREATE INDEX idx_journals_promotion_id ON journals_formation(promotion_id);
CREATE INDEX idx_journals_deadline ON journals_formation(deadline);
```

## 📊 Modèles SQLAlchemy mis à jour

### Établissement

```python
class Etablissement(Base):
    __tablename__ = 'etablissements'

    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    address = Column(String(500))
    city = Column(String(100))
    postal_code = Column(String(10))
    phone = Column(String(20))
    email = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    promotions = relationship("Promotion", back_populates="etablissement")
```

### Promotion (modifié)

```python
class Promotion(Base):
    __tablename__ = 'promotions'

    # ... (colonnes existantes)
    etablissement_id = Column(Integer, ForeignKey('etablissements.id'), nullable=False)

    # Relations
    etablissement = relationship("Etablissement", back_populates="promotions")
    journals = relationship("JournalDeFormation", back_populates="promotion")
```

### JournalDeFormation (modifié)

```python
class JournalDeFormation(Base):
    __tablename__ = 'journals_formation'

    # ... (colonnes existantes)
    promotion_id = Column(Integer, ForeignKey('promotions.id'), nullable=False)
    deadline = Column(DateTime, nullable=False)

    # Relations
    promotion = relationship("Promotion", back_populates="journals")
```

## 🔐 Logique métier : Gestion des deadlines

### Règles implémentées

1. **Création d'un journal** : Le champ `deadline` est obligatoire
2. **Modification d'un journal** :
   - ❌ **Apprenti** : Ne peut plus modifier après la deadline
   - ✅ **Coordinatrice** : Peut toujours modifier (même après deadline)
3. **Suppression d'un journal** : Mêmes règles que pour la modification
4. **Modification de la deadline** : Seule la coordinatrice peut changer la deadline

### Code de vérification

```python
def _is_before_deadline(self, journal) -> bool:
    """Vérifier si la deadline n'est pas dépassée"""
    now = datetime.utcnow()
    return now <= journal.deadline

# Dans update_journal()
if current_user.role != UserRole.COORDINATRICE:
    if not self._is_before_deadline(journal):
        raise PermissionError("Impossible de modifier : deadline dépassée")
```

## 🗂️ Schémas Pydantic mis à jour

### JournalBase
```python
class JournalBase(BaseModel):
    description: str
    hours: int
    date: datetime
    deadline: datetime  # ← Nouveau champ
    status: str
```

### JournalCreate
```python
class JournalCreate(JournalBase):
    apprenti_id: int
    promotion_id: int  # ← Nouveau champ
```

### JournalResponse
```python
class JournalResponse(JournalBase):
    id: int
    apprenti_id: int
    promotion_id: int  # ← Nouveau champ
    created_at: datetime
    updated_at: datetime
```

## 📝 Exemples d'utilisation

### 1. Créer un établissement

```python
from app.db.database import SessionLocal
from app.db.sql_models import Etablissement

db = SessionLocal()
etab = Etablissement(
    name="ESEO",
    city="Angers",
    postal_code="49000"
)
db.add(etab)
db.commit()
```

### 2. Créer un journal avec deadline

```json
POST /api/journals/
{
  "apprenti_id": 1,
  "promotion_id": 1,
  "description": "Stage en développement web",
  "hours": 8,
  "date": "2025-12-05T09:00:00Z",
  "deadline": "2025-12-12T23:59:59Z",
  "status": "draft"
}
```

### 3. Tenter de modifier après deadline

```python
# Journa avec deadline = 2025-12-01
# Aujourd'hui = 2025-12-05

# Apprenti essaie de modifier
→ PermissionError: "Impossible de modifier : deadline dépassée"

# Coordinatrice essaie de modifier
→ ✅ Modification autorisée
```

## 🚀 Migration : Comment appliquer

### Étape 1 : Exécuter le script de migration

```bash
docker compose exec backend python /app/scripts/run_migration.py
```

### Étape 2 : Vérifier que tout s'est bien passé

```bash
docker compose exec postgres psql -U sigl_user -d sigl_db -c "\d etablissements"
docker compose exec postgres psql -U sigl_user -d sigl_db -c "\d journals_formation"
```

### Étape 3 : Redémarrer le backend

```bash
docker compose restart backend
```

## ⚠️ Points d'attention

### Données existantes

- **Établissement par défaut** : Un établissement "ESEO" est automatiquement créé
- **Promotion par défaut** : Si aucune promotion n'existe, "Promotion 2025" est créée
- **Journaux existants** :
  - `promotion_id` : Assigné à la première promotion disponible
  - `deadline` : Calculée automatiquement = `date du journal + 7 jours`

### Comportement en production

Si vous avez des données en production :
1. Assurez-vous d'avoir une sauvegarde de la base
2. Testez d'abord sur un environnement de staging
3. Prévoyez un temps de maintenance pour la migration
4. Vérifiez les deadlines des journaux existants après migration

## 🔄 Rollback (annulation)

Pour annuler cette migration :

```bash
docker compose exec backend python -c "
from alembic.versions.001_add_etablissement_and_update_models import downgrade
downgrade()
"
```

**⚠️ ATTENTION** : Le rollback supprimera les données des établissements et les liens promotion↔établissement !

## 📊 Impact sur les performances

### Index créés
- `idx_promotions_etablissement_id` : Accélère les requêtes promotions par établissement
- `idx_journals_promotion_id` : Accélère les requêtes journaux par promotion
- `idx_journals_deadline` : Accélère les requêtes de vérification de deadline

### Requêtes SQL optimisées

```sql
-- Récupérer tous les journaux d'une promotion
SELECT * FROM journals_formation
WHERE promotion_id = 1
ORDER BY date DESC;

-- Journaux dont la deadline est dépassée
SELECT * FROM journals_formation
WHERE deadline < NOW();
```

## ✅ Tests

### Test 1 : Créer un journal avec deadline

```bash
curl -X POST http://localhost:8000/api/journals/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "apprenti_id": 1,
    "promotion_id": 1,
    "description": "Test journal",
    "hours": 8,
    "date": "2025-12-05T10:00:00Z",
    "deadline": "2025-12-12T23:59:59Z"
  }'
```

### Test 2 : Modifier un journal avant deadline

```bash
curl -X PUT http://localhost:8000/api/journals/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Modification avant deadline"
  }'
```

### Test 3 : Tenter de modifier après deadline

```bash
# Attendre que la deadline soit dépassée ou la modifier dans la DB
curl -X PUT http://localhost:8000/api/journals/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Modification après deadline"
  }'

# Résultat attendu : 403 Forbidden
# {"detail": "Impossible de modifier : deadline dépassée"}
```

## 📚 Références

- **Fichiers modifiés** :
  - `backend/app/db/sql_models.py` : Modèles SQLAlchemy
  - `backend/app/schemas/journal.py` : Schémas Pydantic
  - `backend/app/services/journal_service.py` : Logique métier
  - `backend/app/repositories/sql_repositories.py` : Accès données
  - `backend/alembic/versions/001_*.py` : Script de migration

- **Documentation** :
  - [SQLAlchemy Relationships](https://docs.sqlalchemy.org/en/14/orm/relationships.html)
  - [Alembic Migration Guide](https://alembic.sqlalchemy.org/en/latest/tutorial.html)
  - [Pydantic Models](https://docs.pydantic.dev/latest/)

## 🤝 Contact

Pour toute question sur cette migration, contacter l'équipe de développement SIGL.

---

**Version** : 1.0.0
**Dernière mise à jour** : 2025-12-05
