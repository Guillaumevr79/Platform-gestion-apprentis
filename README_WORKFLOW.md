# 📚 Index de la Documentation: Workflow Cohérent

## 🎯 Vous posez la question:
> "Comment fonctionne le système? Une fois que la coordinatrice assigne un étudiant à un maître d'apprentissage, celui-ci peut-il voir et consulter le journal de cet étudiant?"

## ✅ Réponse Courte
**OUI! Le système est cohérent et sécurisé.**

- ✅ Seule la coordinatrice peut créer une assignation
- ✅ L'apprenti crée ses journaux (seulement les siens)
- ✅ Le MA voit UNIQUEMENT les journaux de ses apprentis assignés
- ✅ La sécurité empêche un MA de voir d'autres apprentis

---

## 📖 Documentation Disponible

### 1. **[WORKFLOW_EXPLAINED.md](./WORKFLOW_EXPLAINED.md)** ⭐ COMMENCER ICI
**Meilleur point de départ - 5-10 minutes**

- 📍 La question posée
- ✅ La réponse (cohérence confirmée)
- 📊 Les 5 étapes du workflow complète (coordinatrice → apprenti → MA)
- 🔐 Comment la sécurité verrouille l'accès
- 📊 Tableau récapitulatif
- 🏗️ L'architecture qui le permet

**À lire si vous voulez**: Une vue globale du système

---

### 2. **[WORKFLOW_COHERENCE.md](./WORKFLOW_COHERENCE.md)** 
**Détails techniques - 15-20 minutes**

```
├── 🎯 Vue d'ensemble du flux
│   ├── Diagramme Coordinatrice → Apprenti → MA
│   └── Flèches montrant le flux
│
├── 🔗 Flux API complet
│   ├── Phase 1: ASSIGNMENT (relations créées)
│   │   └── POST /api/relations/ avec validation stricte
│   │
│   ├── Phase 2: JOURNAL CREATION (apprenti remplit)
│   │   └── POST /api/journals/ avec permissions
│   │
│   ├── Phase 3: CONSULTATION (MA voit ses apprentis)
│   │   ├── GET /api/relations/responsable/{id}/apprentis
│   │   ├── GET /api/journals/apprenti/{id}
│   │   └── Avec vérification stricte: 16 in [16, 17]?
│   │
│   └── Phase 4: DÉTAILS & COMMENTAIRES
│       └── GET /api/journals/{id} + POST /api/comments/
│
├── 🔐 Synthèse de la sécurité
│   └── Tableau vérifiant chaque étape
│
├── 📊 Diagramme des tables
│   └── Montre comment users, apprenti_responsable, journals s'articulent
│
└── ✅ Test du workflow complet
    └── Vérifications de cohérence
```

**À lire si vous voulez**: Comprendre le flow API step-by-step

---

### 3. **[API_WORKFLOW_DETAILED.md](./API_WORKFLOW_DETAILED.md)**
**Documentation API détaillée - 20-30 minutes**

```
Contient:
├── Phase 1: POST /api/relations/
│   ├── Request body exact
│   ├── Permissions requises
│   ├── Validations effectuées
│   ├── Response attendue
│   └── BD impact (INSERT apprenti_responsable)
│
├── Phase 2: POST /api/journals/
│   ├── Request body
│   ├── Validations (apprenti ne crée que son propre journal)
│   ├── Response avec template enrichissement
│   └── BD impact (INSERT journals_formation)
│
├── Phase 3a: GET /api/relations/responsable/{id}/apprentis
│   ├── Query SQL exact exécuté
│   ├── Response: liste d'apprentis
│   └── Comment ça charge dans le dropdown du MA
│
├── Phase 3b: GET /api/journals/apprenti/{id} ⭐ CLUE!
│   ├── Validation interne (permission check)
│   ├── Appel de _can_access_apprenti(16, MA#2)
│   ├── Appel de get_apprentis_ids_for_ma(2) → [16, 17, ...]
│   ├── Vérification: 16 in [16, 17, ...] → ✅ YES
│   ├── Query de journaux retournée
│   └── Exemple d'accès refusé (apprenti 99 non assigné)
│
├── Phase 4: GET /api/journals/{id} + POST /api/comments/
│   ├── Détails du journal
│   └── Ajouter commentaire
│
└── 📋 Tableau de tous les endpoints avec permissions
```

**À lire si vous voulez**: Documentation détaillée de chaque endpoint

---

### 4. **[FILE_STRUCTURE_WORKFLOW.md](./FILE_STRUCTURE_WORKFLOW.md)**
**Structure du code source - 30-40 minutes**

```
Montre où se trouve chaque logique:

├── 📁 Backend - Models (sql_models.py)
│   ├── User model avec relations
│   ├── JournalDeFormation model
│   └── apprenti_responsable N-to-N table
│
├── 📁 Backend - Repository (sql_repositories.py) ⭐ CLUE
│   ├── get_apprentis_ids_for_ma() → query N-to-N
│   ├── add_apprenti_responsable() → INSERT
│   └── get_responsable_apprentis() → SELECT tous les apprentis
│
├── 📁 Backend - Services
│   ├── relation_service.py → assign_relation() + validations
│   └── journal_service.py → list_journals_by_apprenti() + _can_access_apprenti()
│
├── 📁 Backend - Routes (journals.py, relations.py)
│   ├── @router.post("/") → create_relation()
│   ├── @router.get("/apprenti/{id}") → list_journals_by_apprenti()
│   └── JWT + current_user dependency
│
├── 📁 Frontend - API Calls
│   ├── getResponsableApprentis(token, id)
│   ├── getApprentiJournals(apprentiId, token)
│   └── createRelation(token, payload)
│
├── 📁 Frontend - Components
│   ├── MADashboard.jsx → loadApprentis() → JournalsList.jsx
│   ├── JournalsList.jsx → loadJournals(apprentiId) → affiche journaux
│   ├── DragDropAssignRelation.jsx → assignation drag-drop
│   └── CoordinatriceRelationsPage.jsx → interface coordinatrice
│
└── 🔄 Diagramme: Qui appelle qui?
    └── Montre le flux Backend Frontend
```

**À lire si vous voulez**: Savoir où est le code qui implémenta chaque partie

---

### 5. **[TEST_WORKFLOW.md](./TEST_WORKFLOW.md)**
**Tests pratiques - 10-15 minutes par test**

```
Contient des tests réels à exécuter:

├── Test 1: Vérifier l'assignment existant
│   ├── SQL query: SELECT FROM apprenti_responsable
│   └── Devrait voir la relation (16, 2, 'maitre')
│
├── Test 2: Test API - MA récupère ses apprentis
│   ├── curl POST /api/auth/login (get token)
│   └── curl GET /api/relations/responsable/2/apprentis
│       └── Devrait voir apprenti ID 16
│
├── Test 3: Test API - MA récupère les journaux
│   ├── curl GET /api/journals/apprenti/16
│   └── Devrait voir [journal 101, journal 102]
│
├── Test 4: Test de SÉCURITÉ (négatif)
│   ├── curl GET /api/journals/apprenti/99 (apprenti non assigné)
│   └── Devrait retourner 403 FORBIDDEN
│
├── Test 5: Test Frontend - Navigation complète
│   ├── Aller sur http://localhost:5173
│   ├── Connexion maitre@sigl.com
│   ├── Sélectionner apprenti dans dropdown
│   ├── Voir les journaux
│   └── Ajouter un commentaire
│
├── Test 6: Performance (pas de N+1)
│   ├── Activer SQL_ECHO=true
│   ├── Compter les queries SQL
│   └── Vérifier pas de problème N+1
│
└── Test 7: Workflow intégration complète
    └── Coordinatrice assigne → Apprenti crée journal → MA voit
```

**À lire si vous voulez**: Valider que ça marche réellement

---

## 🗺️ Recommandation de Lecture

### 👶 Vous êtes débutant?
1. Lisez: **[WORKFLOW_EXPLAINED.md](./WORKFLOW_EXPLAINED.md)** (5-10 min)
2. Ensuite: **[WORKFLOW_COHERENCE.md](./WORKFLOW_COHERENCE.md)** (15-20 min)
3. Optionnel: Faites les **Tests 1-5 de [TEST_WORKFLOW.md](./TEST_WORKFLOW.md)** pour voir en pratique

### 👨‍💻 Vous êtes développeur?
1. Lisez: **[API_WORKFLOW_DETAILED.md](./API_WORKFLOW_DETAILED.md)** (20-30 min)
2. Lisez: **[FILE_STRUCTURE_WORKFLOW.md](./FILE_STRUCTURE_WORKFLOW.md)** (30-40 min)
3. Exécutez: **Tous les tests de [TEST_WORKFLOW.md](./TEST_WORKFLOW.md)** (1-2 heures)

### 🏗️ Vous êtes architect?
1. Lisez: **[WORKFLOW_COHERENCE.md](./WORKFLOW_COHERENCE.md)** (15-20 min)
2. Consultez: Diagramme dans **[FILE_STRUCTURE_WORKFLOW.md](./FILE_STRUCTURE_WORKFLOW.md)** (10 min)
3. Vérifiez: Performances via **Test 6 dans [TEST_WORKFLOW.md](./TEST_WORKFLOW.md)** (20 min)

---

## 🎯 Les Points Clés à Retenir

### 1️⃣ **La Relation** (apprenti_responsable table)
```sql
apprenti_id │ responsable_id │ relation_type
─────────────┼────────────────┼───────────────
      16     │       2        │ maitre
```
👉 C'est LE ciment qui relie apprenti et MA

### 2️⃣ **La Vérification** (get_apprentis_ids_for_ma function)
```python
def get_apprentis_ids_for_ma(ma_id: int) -> List[int]:
    # SELECT apprenti_id FROM apprenti_responsable WHERE responsable_id = ma_id
    # Retourne [16, 17, ...] pour MA #2
    # → C'est cette fonction qui VERROUILLE l'accès!
```
👉 C'est ce qui empêche un MA de voir d'autres apprentis

### 3️⃣ **La Permission Check** (_can_access_apprenti function)
```python
def _can_access_apprenti(self, apprenti_id, current_user) -> bool:
    if current_user.role == MAITRE_APPRENTISSAGE:
        apprenti_ids = self.get_apprentis_ids_for_ma(current_user.id)
        return apprenti_id in apprenti_ids  # ← La vérification!
```
👉 C'est où on bloque ou on autorise

### 4️⃣ **Le Flux Complet**
```
Coordinatrice assigne (16 ↔ 2)
        ↓
Apprenti crée journal (journal.apprenti_id = 16)
        ↓
MA accède dashboard (charger mes apprentis)
        ↓
MA sélectionne apprenti 16
        ↓
Frontend appelle GET /api/journals/apprenti/16
        ↓
Backend vérifie: 16 in get_apprentis_ids_for_ma(2)?
        ↓
Si OUI ✅ → retourne journaux
Si NON ❌ → retourne 403 FORBIDDEN
```

---

## 🔍 Quick Reference

| Concept | Localisation | Rôle |
|---------|--------------|------|
| **Models** | `backend/app/db/sql_models.py` | Définir la structure des données |
| **Repository** | `backend/app/repositories/sql_repositories.py` | Accès à la BD (queries) |
| **Service** | `backend/app/services/` | Logique métier + permissions |
| **Routes** | `backend/app/routes/` | Endpoints HTTP + JWT |
| **Frontend API** | `frontend/src/api/` | Calls vers endpoints |
| **Components** | `frontend/src/components/` | UI React |
| **Permissions** | `journal_service.py:_can_access_apprenti()` | 🔑 Le verrouillage |
| **Relations** | `sql_models.py:apprenti_responsable_table` | 🔑 Le lien |

---

## ❓ FAQ Rapide

### Q: Un MA peut-il voir les journaux d'un apprenti qui ne lui est pas assigné?
**A**: ❌ NON! La fonction `_can_access_apprenti()` retourne False, et l'API retourne 403 FORBIDDEN.

### Q: Qui peut créer une relation (assignation)?
**A**: ✅ UNIQUEMENT la coordinatrice (vérification dans `assign_relation()`)

### Q: Qui peut créer des journaux?
**A**: ✅ N'importe quel apprenti (mais UNIQUEMENT son propre journal)

### Q: Comment le MA sait qui sont ses apprentis?
**A**: Via l'endpoint `GET /api/relations/responsable/{ma_id}/apprentis` qui interroge la table `apprenti_responsable`

### Q: Comment le système empêche les injections de permission?
**A**: Via des vérifications strictes:
- Vérification JWT (qui est l'utilisateur?)
- Vérification de rôle (APPRENTI, MA, COORDINATRICE?)
- Vérification de relation (est-ce mon apprenti?)

---

## ✅ Conclusion

**Le système est COHÉRENT parce que:**
1. ✅ Lien d'assignment clair dans BD
2. ✅ Permissions vérifiées à chaque requête
3. ✅ Pas de contournement possible
4. ✅ Extensible et performant

**Tous les fichiers de documentation expliquent différents niveaux de détail du même système.**

**Choisissez celui qui vous convient et commencez la lecture! 📖**
