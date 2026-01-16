# 🔀 Schéma des Endpoints API et Flux de Données

## 📡 Endpoints impliqués dans le workflow cohérent

### **Phase 1: ASSIGNATION** (Coordinatrice)

```
┌─────────────────────────────────────────────────────────────────┐
│ POST /api/relations/                                             │
├─────────────────────────────────────────────────────────────────┤
│ Crée une relation apprenti ↔ responsable                         │
│                                                                   │
│ Request Body:                                                    │
│ {                                                                │
│   "apprenti_id": 16,                                            │
│   "responsable_id": 2,                                          │
│   "relation_type": "maitre"  // ou "tuteur", "rh"             │
│ }                                                                │
│                                                                   │
│ Permissions: ✅ COORDINATRICE ONLY                             │
│ Validation:                                                      │
│   - current_user.role == COORDINATRICE                          │
│   - user (apprenti_id) exist et role == APPRENTI               │
│   - user (responsable_id) exist et role == MAITRE_APPRENTISSAGE│
│   - Un apprenti ne peut avoir qu'UN seul "maitre" ou "tuteur"  │
│                                                                   │
│ Response (201):                                                  │
│ {                                                                │
│   "id": "16_2",                                                 │
│   "apprenti_id": "16",                                          │
│   "responsable_id": "2",                                        │
│   "relation_type": "maitre",                                    │
│   "active": true,                                               │
│   "created_at": "2025-01-14T12:30:00"                          │
│ }                                                                │
└─────────────────────────────────────────────────────────────────┘
         ⬇️ INSERT INTO apprenti_responsable (...)
         
   ┌──────────────────────────────────────┐
   │ apprenti_responsable table           │
   ├──────────────────────────────────────┤
   │ apprenti_id: 16                      │
   │ responsable_id: 2                    │
   │ relation_type: 'maitre'              │
   │ created_at: 2025-01-14 12:30:00     │
   └──────────────────────────────────────┘
```

---

### **Phase 2: JOURNAL CREATION** (Apprenti)

```
┌─────────────────────────────────────────────────────────────────┐
│ POST /api/journals/                                              │
├─────────────────────────────────────────────────────────────────┤
│ Crée une entrée de journal de formation                          │
│                                                                   │
│ Request Body:                                                    │
│ {                                                                │
│   "apprenti_id": 16,                                            │
│   "template_id": 3,                                             │
│   "status": "submitted",                                        │
│   "date": "2025-01-14",                                         │
│   "periodes": [                                                 │
│     {                                                            │
│       "date_debut": "2025-01-10",                              │
│       "date_fin": "2025-01-14",                                │
│       "description_missions": "..."                             │
│     }                                                            │
│   ]                                                              │
│ }                                                                │
│                                                                   │
│ Permissions: ✅ APPRENTI (own journal only)                    │
│ Validation:                                                      │
│   - current_user.role == APPRENTI                              │
│   - apprenti_id == current_user.id (apprenti can only create own)
│   - template exists                                             │
│   - apprenti's promotion matches template's promotion           │
│                                                                   │
│ Response (201):                                                  │
│ {                                                                │
│   "id": 101,                                                    │
│   "apprenti_id": 16,                                            │
│   "template_id": 3,                                             │
│   "date": "2025-01-14",                                         │
│   "status": "submitted",                                        │
│   "template_title": "Journal Semaine 1",                       │
│   "deadline": "2025-01-20",                                     │
│   "created_at": "2025-01-14T14:20:00"                          │
│ }                                                                │
└─────────────────────────────────────────────────────────────────┘
         ⬇️ INSERT INTO journals_formation (...)
         
   ┌──────────────────────────────────────┐
   │ journals_formation table             │
   ├──────────────────────────────────────┤
   │ id: 101                              │
   │ apprenti_id: 16                      │
   │ template_id: 3                       │
   │ date: 2025-01-14                     │
   │ status: 'submitted'                  │
   │ created_at: 2025-01-14 14:20:00     │
   └──────────────────────────────────────┘
```

---

### **Phase 3a: CHARGER LES APPRENTIS DU MA** (MA Dashboard)

```
┌─────────────────────────────────────────────────────────────────┐
│ GET /api/relations/responsable/{responsable_id}/apprentis        │
├─────────────────────────────────────────────────────────────────┤
│ Récupère la liste des apprentis assignés à ce responsable        │
│                                                                   │
│ URL Params:                                                      │
│   responsable_id: 2  (ID du MA connecté)                        │
│                                                                   │
│ Headers:                                                         │
│   Authorization: Bearer <JWT_TOKEN>                             │
│                                                                   │
│ Permissions: ✅ ANY (chacun récupère ses propres apprentis)     │
│ Validation:                                                      │
│   - current_user.id ou current_user.id == responsable_id        │
│   - Si autre utilisateur essaie → Permission Error              │
│                                                                   │
│ Response (200):                                                  │
│ [                                                                │
│   {                                                              │
│     "id": 16,                                                   │
│     "email": "apprenti@sigl.com",                              │
│     "first_name": "Jean",                                       │
│     "last_name": "Apprenti",                                    │
│     "role": "apprenti",                                         │
│     ...                                                          │
│   },                                                             │
│   {                                                              │
│     "id": 17,                                                   │
│     "email": "marie@sigl.com",                                 │
│     "first_name": "Marie",                                      │
│     "last_name": "Dupont",                                      │
│     "role": "apprenti",                                         │
│     ...                                                          │
│   }                                                              │
│ ]                                                                │
│                                                                   │
│ Backend Query:                                                   │
│ SELECT DISTINCT users.*                                         │
│ FROM users                                                       │
│ JOIN apprenti_responsable ON users.id = apprenti_responsable.apprenti_id
│ WHERE apprenti_responsable.responsable_id = 2                   │
└─────────────────────────────────────────────────────────────────┘
         ⬇️ Repository.get_responsable_apprentis(2)
         
   ┌──────────────────────────────────────────────┐
   │ Query sur apprenti_responsable               │
   ├──────────────────────────────────────────────┤
   │ WHERE responsable_id = 2                     │
   │                                               │
   │ apprenti_id │ responsable_id │ relation_type │
   │ ───────────────────────────────────────────  │
   │      16     │        2       │    maitre     │
   │      17     │        2       │    maitre     │
   └──────────────────────────────────────────────┘
```

---

### **Phase 3b: CHARGER LES JOURNAUX D'UN APPRENTI** (JournalsList)

```
┌─────────────────────────────────────────────────────────────────┐
│ GET /api/journals/apprenti/{apprenti_id}                         │
├─────────────────────────────────────────────────────────────────┤
│ Récupère les journaux d'un apprenti spécifique (MA1)            │
│                                                                   │
│ URL Params:                                                      │
│   apprenti_id: 16  (Jean Apprenti)                              │
│                                                                   │
│ Query Params:                                                    │
│   skip: 0                                                        │
│   limit: 100                                                     │
│                                                                   │
│ Headers:                                                         │
│   Authorization: Bearer <JWT_TOKEN>  (MA token)                │
│                                                                   │
│ Permissions: ✅ MAITRE_APPRENTISSAGE (his apprentis) or         │
│             ✅ COORDINATRICE (all)                              │
│             ✅ APPRENTI (self)                                  │
│                                                                   │
│ VALIDATION INTERNE (journal_service):                           │
│                                                                   │
│   1. _can_access_apprenti(16, current_user=MA#2)?              │
│      → Appelle: get_apprentis_ids_for_ma(2)                    │
│      → Query: SELECT apprenti_id FROM apprenti_responsable      │
│                WHERE responsable_id = 2                          │
│      → Résultat: [16, 17, ...]                                 │
│      → Check: 16 in [16, 17, ...] → ✅ TRUE                   │
│                                                                   │
│   2. Si vérification OK, retourne journaux                      │
│                                                                   │
│ Response (200):                                                  │
│ [                                                                │
│   {                                                              │
│     "id": 101,                                                  │
│     "apprenti_id": 16,                                          │
│     "template_id": 3,                                           │
│     "date": "2025-01-14",                                       │
│     "status": "submitted",                                      │
│     "template_title": "Journal Semaine 1",                     │
│     "template_description": "...",                              │
│     "deadline": "2025-01-20",                                   │
│     "created_at": "2025-01-14T14:20:00",                       │
│     "updated_at": "2025-01-14T14:20:00"                        │
│   },                                                             │
│   {                                                              │
│     "id": 102,                                                  │
│     "apprenti_id": 16,                                          │
│     "template_id": 3,                                           │
│     "date": "2025-01-15",                                       │
│     "status": "draft",                                          │
│     ...                                                          │
│   }                                                              │
│ ]                                                                │
│                                                                   │
│ Backend Query:                                                   │
│ SELECT * FROM journals_formation                                │
│ WHERE apprenti_id = 16                                          │
│ ORDER BY date DESC                                              │
│ LIMIT 100                                                       │
└─────────────────────────────────────────────────────────────────┘
         ⬇️ Permission check is crucial here!
         
   ┌────────────────────────────────────────────┐
   │ PERMISSION FLOW (Simplified)               │
   ├────────────────────────────────────────────┤
   │ 1. MA#2 → GET /api/journals/apprenti/16   │
   │ 2. Backend checks: MA#2 can access 16?    │
   │    → get_apprentis_ids_for_ma(2)          │
   │    → [16, 17] ✅ YES                      │
   │ 3. Return journals of 16                  │
   │                                            │
   │ BUT if MA#2 tried → GET /api/journals/apprenti/99
   │    (an apprenti not assigned to them)      │
   │ 2. Backend checks: MA#2 can access 99?    │
   │    → get_apprentis_ids_for_ma(2)          │
   │    → [16, 17] ✅ NO (99 not in list)     │
   │ 3. Return 403 FORBIDDEN                   │
   └────────────────────────────────────────────┘
```

---

### **Phase 4: VOIR LES DÉTAILS & AJOUTER COMMENTAIRES** (Optional)

```
┌─────────────────────────────────────────────────────────────────┐
│ GET /api/journals/{journal_id}                                   │
├─────────────────────────────────────────────────────────────────┤
│ Récupère les détails d'un journal spécifique                    │
│ Same permission checks as Phase 3b                               │
│                                                                   │
│ Response (200):                                                  │
│ {                                                                │
│   "id": 101,                                                    │
│   "apprenti_id": 16,                                            │
│   "template_id": 3,                                             │
│   "date": "2025-01-14",                                         │
│   "status": "submitted",                                        │
│   "periodes": [                                                 │
│     {                                                            │
│       "date_debut": "2025-01-10",                              │
│       "date_fin": "2025-01-14",                                │
│       "description_missions": "Travail sur authentification"   │
│     }                                                            │
│   ],                                                             │
│   "created_at": "2025-01-14T14:20:00"                          │
│ }                                                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ POST /api/comments/                                              │
├─────────────────────────────────────────────────────────────────┤
│ Ajouter un commentaire sur un journal                            │
│                                                                   │
│ Request Body:                                                    │
│ {                                                                │
│   "journal_id": 101,                                            │
│   "content": "Bon travail, continue comme ça!"                 │
│ }                                                                │
│                                                                   │
│ Permissions: ✅ MA, COORDINATRICE                              │
│             (apprenti cannot comment on own?)                    │
│                                                                   │
│ Response (201):                                                  │
│ {                                                                │
│   "id": 201,                                                    │
│   "journal_id": 101,                                            │
│   "author_id": 2,  // MA#2                                     │
│   "content": "Bon travail, continue comme ça!",               │
│   "created_at": "2025-01-14T15:30:00"                          │
│ }                                                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔑 Points Clés pour la Cohérence

### **1. La requête qui vérifie la permission du MA** ⭐

```python
# Backend: sql_repositories.py
def get_apprentis_ids_for_ma(self, ma_id: int) -> List[int]:
    """
    🔑 CETTE FONCTION EST CRITIQUE!
    Elle vérifie que le MA peut accéder à cet apprenti
    """
    stmt = select(apprenti_responsable_table.c.apprenti_id).where(
        apprenti_responsable_table.c.responsable_id == ma_id
    )
    result = self.db.execute(stmt)
    # Retourne: [16, 17, ...] (apprentis assignés au MA)
    return [row[0] for row in result.fetchall()]
```

### **2. Comment ça s'utilise**

```python
# Backend: journal_service.py
def _can_access_apprenti(self, apprenti_id: int, current_user: User) -> bool:
    if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
        # 🔑 Appel à la fonction clé
        apprenti_ids = self.user_repository.get_apprentis_ids_for_ma(current_user.id)
        # apprenti_ids = [16, 17, ...]
        return apprenti_id in apprenti_ids  # ✅ Vérification stricte
```

---

## 📋 Tableau Récapitulatif des Endpoints

| Endpoint | Méthode | Rôle | Action |
|----------|---------|------|--------|
| `/api/relations/` | POST | COORDINATRICE | ✅ Assigner un apprenti au MA |
| `/api/relations/responsable/{id}/apprentis` | GET | MA | ✅ Voir mes apprentis assignés |
| `/api/journals/` | POST | APPRENTI | ✅ Créer mon journal |
| `/api/journals/apprenti/{id}` | GET | MA | ✅ Voir les journaux d'un apprenti |
| `/api/journals/{id}` | GET | MA | ✅ Voir les détails d'un journal |
| `/api/comments/` | POST | MA | ✅ Ajouter un commentaire |
| `/api/journals/{id}` | PUT | APPRENTI | ✅ Éditer mon journal |
| `/api/journals/{id}` | DELETE | APPRENTI | ✅ Supprimer mon journal |

---

## ✅ Vérification Finale

**Question**: Un MA peut-il voir les journaux d'un apprenti qui ne lui est pas assigné?

**Réponse**: ❌ **NON** - La fonction `get_apprentis_ids_for_ma()` vérifierait que cet apprenti n'est pas dans sa liste et retournerait `403 FORBIDDEN`.

**Exemple d'accès refusé**:
```
MA#2 essaie: GET /api/journals/apprenti/99
Backend:
  1. _can_access_apprenti(99, MA#2)?
  2. get_apprentis_ids_for_ma(2) → [16, 17]
  3. 99 in [16, 17]? → ❌ FALSE
  4. Raise PermissionError
  5. Return 403 FORBIDDEN
```

✅ **C'EST SÉCURISÉ ET COHÉRENT!**
