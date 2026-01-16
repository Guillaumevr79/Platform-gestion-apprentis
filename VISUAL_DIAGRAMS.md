# 🎨 Diagrammes Visuels du Workflow

## 🏗️ Architecture Générale

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              USER LAYER (Frontend)                            │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│   Coordinatrice                        MA Dashboard                Apprenti   │
│   ┌──────────────────────┐             ┌──────────────────────┐              │
│   │ CoordinatriceRelation│             │ MADashboard          │              │
│   │ Page                 │             │ - loadApprentis()    │              │
│   │ ┌────────────────┐   │             │ - Select apprenti    │              │
│   │ │ Drag-drop UI   │   │             │ - View tabs          │              │
│   │ │ Apprentis+MA   │   │             └──────────────────────┘              │
│   │ └────────────────┘   │                                                   │
│   └──────────────────────┘                                                   │
│          ↓                                    ↓                               │
│   POST /api/relations/              GET /api/relations/responsable/2/apprentis
│   {apprenti: 16,                    Returns: [User(16), User(17)]            │
│    responsable: 2,                                                            │
│    relation_type: 'maitre'}         GET /api/journals/apprenti/16            │
│                                     Returns: [Journal(101), Journal(102)]    │
└──────────────────────────────────────────────────────────────────────────────┘
                                       ↓
┌──────────────────────────────────────────────────────────────────────────────┐
│                          SERVICE LAYER (Backend)                              │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  relation_service.py                 journal_service.py                      │
│  ┌──────────────────────┐             ┌──────────────────────┐              │
│  │ assign_relation()    │             │ list_journals_       │              │
│  │ - Verify coordinat..│             │ by_apprenti()        │              │
│  │ - Check roles       │             │ ┌──────────────────┐ │              │
│  │ - Create relation   │             │ │ _can_access_     │ │              │
│  └──────────────────────┘             │ apprenti()        │ │              │
│                                       │ - Check user role │ │              │
│                                       │ - Call get_apprent│ │              │
│                                       │   is_ids_for_ma()│ │              │
│                                       │ - Verify: ID in  │ │              │
│                                       │   apprenti_ids?  │ │              │
│                                       └──────────────────┘ │              │
│                                       └──────────────────────┘              │
└──────────────────────────────────────────────────────────────────────────────┘
                                       ↓
┌──────────────────────────────────────────────────────────────────────────────┐
│                     REPOSITORY LAYER (Data Access)                            │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  user_repository.py                                                          │
│  ┌──────────────────────────────────────────────────────────────┐            │
│  │ get_apprentis_ids_for_ma(ma_id)                              │            │
│  │ ↓ Query:                                                     │            │
│  │ SELECT apprenti_id FROM apprenti_responsable                 │            │
│  │ WHERE responsable_id = ma_id                                 │            │
│  │ ↓ Return: [16, 17, 18, ...]                                │            │
│  └──────────────────────────────────────────────────────────────┘            │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────┐            │
│  │ add_apprenti_responsable(user_id, apprenti_id, type)         │            │
│  │ ↓ Query:                                                     │            │
│  │ INSERT INTO apprenti_responsable (apprenti_id, ...)          │            │
│  │ VALUES (16, 2, 'maitre')                                    │            │
│  └──────────────────────────────────────────────────────────────┘            │
└──────────────────────────────────────────────────────────────────────────────┘
                                       ↓
┌──────────────────────────────────────────────────────────────────────────────┐
│                         DATABASE LAYER (PostgreSQL)                           │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  users table          apprenti_responsable        journals_formation         │
│  ┌────────────┐       ┌──────────────────────┐    ┌──────────────────┐     │
│  │ id: 2      │←─────→│ responsable_id: 2    │    │ apprenti_id: 16  │     │
│  │ email:     │    ┌──│ apprenti_id: 16      │    │ template_id: 3   │     │
│  │ maitre@... │    │  │ relation_type:      │    │ date: 2025-01-14 │     │
│  │ role:      │    │  │ 'maitre'             │    │ status: submitted│     │
│  │ MAITRE_... │    │  └──────────────────────┘    └──────────────────┘     │
│  └────────────┘    │                                                        │
│                    │    comments table                                      │
│  ┌────────────┐    │    ┌──────────────────────┐                           │
│  │ id: 16     │    │    │ journal_id: 101      │                           │
│  │ email:     │    │    │ author_id: 2         │                           │
│  │ apprenti@..├────┘    │ content: "Bon trav.."│                           │
│  │ role:      │         │ created_at: ...      │                           │
│  │ APPRENTI   │         └──────────────────────┘                           │
│  └────────────┘                                                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 🔀 Flux d'Assignation (Étape 1)

```
COORDINATRICE:
  Connexion → http://localhost:5173/coordinatrice/relations
                        ↓
             Drag-drop Interface
             ┌─────────────────────────────────────┐
             │ APPRENTIS           RESPONSABLES     │
             │ ┌──────────┐        ┌──────────┐   │
             │ │ Jean (16)│ ───→  │ MA (2)   │   │ Glisse-dépose
             │ │ Marie(17)│        │ Tuteur(3)│   │
             │ └──────────┘        └──────────┘   │
             │                                     │
             │ [Créer Relations] ← Click           │
             └─────────────────────────────────────┘
                        ↓
              API Call (Frontend):
              POST /api/relations/
              {
                apprenti_id: 16,
                responsable_id: 2,
                relation_type: 'maitre'
              }
                        ↓
              Backend Processing:
              ┌──────────────────────────────────────┐
              │ 1. JWT Validation ✅                 │
              │ 2. Check current_user.role == COORD  │
              │    current_user = User(3, COORDINAT) │
              │    ✅ Authorized                     │
              │ 3. Verify apprenti exists & role     │
              │    User(16, APPRENTI) ✅             │
              │ 4. Verify responsable exists & role  │
              │    User(2, MAITRE_APPRENTISSAGE) ✅  │
              │ 5. Check apprenti doesn't have 2     │
              │    "maitre" (constraint) ✅           │
              │ 6. INSERT into BD via repository     │
              │    ✅ Success                        │
              └──────────────────────────────────────┘
                        ↓
              Database Insert:
              ┌─────────────────────────────────────────┐
              │ INSERT INTO apprenti_responsable        │
              │ (apprenti_id, responsable_id,           │
              │  relation_type, created_at)             │
              │ VALUES (16, 2, 'maitre', NOW())        │
              │                                         │
              │ SELECT * FROM apprenti_responsable;    │
              │ apprenti_id │ responsable_id │ type    │
              │ ─────────────┼────────────────┼────── │
              │      16     │        2       │ maitre │
              └─────────────────────────────────────────┘
                        ↓
              Response to Frontend:
              {
                "id": "16_2",
                "apprenti_id": "16",
                "responsable_id": "2",
                "relation_type": "maitre",
                "active": true,
                "created_at": "2025-01-14T12:30:00"
              }
                        ↓
              Frontend Updates UI:
              "✅ 1 relation créée avec succès!"
```

---

## 📝 Flux de Création de Journal (Étape 2)

```
APPRENTI (Jean, ID 16):
  Connexion → http://localhost:5173/apprenti/dashboard
                        ↓
             Journal Creation Form
             ┌─────────────────────────────┐
             │ Date: 2025-01-14            │
             │ Template: Journal Semaine 1  │
             │ Description:                 │
             │ "Travail sur authent..."     │
             │ Status: submitted           │
             │                              │
             │ [Créer Journal]              │
             └─────────────────────────────┘
                        ↓
              API Call (Frontend):
              POST /api/journals/
              {
                apprenti_id: 16,
                template_id: 3,
                date: "2025-01-14",
                status: "submitted",
                periodes: [...]
              }
                        ↓
              Backend Processing:
              ┌──────────────────────────────────────┐
              │ 1. JWT Validation ✅                 │
              │ 2. Check current_user.role == APPREN │
              │    current_user = User(16, APPRENTI) │
              │    ✅ Authorized                     │
              │ 3. Verify apprenti_id == current_id  │
              │    16 == 16 ✅ (apprenti can't      │
              │    create for others)                │
              │ 4. Verify template exists           │
              │    Template(3) ✅                    │
              │ 5. Verify promotion match            │
              │    Apprenti(16).promotion ==         │
              │    Template(3).promotion ✅          │
              │ 6. INSERT journal via repository     │
              │    ✅ Success                        │
              └──────────────────────────────────────┘
                        ↓
              Database Insert:
              ┌──────────────────────────────────────┐
              │ INSERT INTO journals_formation        │
              │ (apprenti_id, template_id, date,     │
              │  status, created_at)                 │
              │ VALUES (16, 3, '2025-01-14',         │
              │         'submitted', NOW())          │
              │                                       │
              │ Result: Journal ID = 101            │
              │                                       │
              │ SELECT * FROM journals_formation;   │
              │ id │ apprenti_id │ template_id │...  │
              │ ──┼─────────────┼─────────────┼──── │
              │101 │     16     │      3      │ ... │
              └──────────────────────────────────────┘
```

---

## 👁️ Flux de Consultation (Étapes 3-5) ← KEY PART!

```
MAITRE D'APPRENTISSAGE (ID 2):
  Connexion → http://localhost:5173/maitre-apprentissage
                        ↓
             Dashboard Loads
             useEffect(() => {
               loadApprentis();  ← Fetch my apprentis
             })
                        ↓
              API Call #1:
              GET /api/relations/responsable/2/apprentis
              Headers: Authorization: Bearer <ma_token>
                        ↓
              Backend Processing:
              ┌────────────────────────────────────────┐
              │ 1. JWT Validation ✅                   │
              │    current_user = User(2, MAITRE_APPR) │
              │ 2. Check responsable_id == current_user
              │    2 == 2 ✅ (can't see others)        │
              │ 3. Query repository                    │
              │    get_responsable_apprentis(2)        │
              │ 4. Repository executes:                │
              │    SELECT users.* FROM users           │
              │    JOIN apprenti_responsable ON ...   │
              │    WHERE responsable_id = 2           │
              │ 5. Results: [User(16), User(17), ...]  │
              │    ✅ Success                          │
              └────────────────────────────────────────┘
                        ↓
              Frontend Response:
              [
                {
                  "id": 16,
                  "email": "apprenti@sigl.com",
                  "first_name": "Jean",
                  "last_name": "Apprenti",
                  "role": "apprenti"
                },
                {
                  "id": 17,
                  "email": "marie@sigl.com",
                  "first_name": "Marie",
                  "last_name": "Dupont",
                  "role": "apprenti"
                }
              ]
                        ↓
              Frontend Renders:
              ┌──────────────────────────────────┐
              │ Suivi des Apprentis              │
              │ ┌────────────────────────────┐   │
              │ │ Sélectionner un apprenti   │   │
              │ │ [v] Jean Apprenti - appren│   │ ← User selects
              │ │     marie@sigl.com         │   │
              │ └────────────────────────────┘   │
              │                                   │
              │ 1 apprenti assigné                │
              └──────────────────────────────────┘
                        ↓
              On Apprenti Selection:
              selectedApprenti = User(16)
              Component activates: <JournalsList apprentiId={16} />
                        ↓
              API Call #2:
              GET /api/journals/apprenti/16
              Headers: Authorization: Bearer <ma_token>
                        ↓
              🔑 CRITICAL SECURITY CHECK:
              ┌─────────────────────────────────────────────┐
              │ Backend Processing:                         │
              │ 1. JWT Validation ✅                        │
              │    current_user = User(2, MAITRE_APPR)     │
              │ 2. Call: _can_access_apprenti(16, user)    │
              │    → Check if current_user is MAITRE       │
              │    → Call: get_apprentis_ids_for_ma(2)     │
              │      SELECT apprenti_id                    │
              │      FROM apprenti_responsable             │
              │      WHERE responsable_id = 2              │
              │      RESULTS: [16, 17, 18, ...]           │
              │    → Verify: 16 in [16, 17, 18]?          │
              │    ✅ YES! Permission GRANTED              │
              │ 3. Retrieve journals for apprenti 16        │
              │    SELECT * FROM journals_formation        │
              │    WHERE apprenti_id = 16                  │
              │    RESULTS: [Journal(101), Journal(102)]   │
              │ 4. Enrich with template info               │
              │ 5. Return to frontend ✅                    │
              └─────────────────────────────────────────────┘
                        ↓
              Frontend Response:
              [
                {
                  "id": 101,
                  "apprenti_id": 16,
                  "template_id": 3,
                  "date": "2025-01-14",
                  "status": "submitted",
                  "template_title": "Journal Semaine 1",
                  "deadline": "2025-01-20"
                },
                {
                  "id": 102,
                  "apprenti_id": 16,
                  "template_id": 3,
                  "date": "2025-01-15",
                  "status": "draft",
                  "template_title": "Journal Semaine 2",
                  "deadline": "2025-01-27"
                }
              ]
                        ↓
              Frontend Renders:
              ┌──────────────────────────────────┐
              │ Journaux de formation (2)         │
              ├──────────────────────────────────┤
              │ ┌─────────────────────────────┐  │
              │ │ 📅 14 janvier               │  │
              │ │ ✅ Soumis                   │  │
              │ │                              │  │ ← Clickable
              │ │ Travail sur authent...      │  │
              │ └─────────────────────────────┘  │
              │                                   │
              │ ┌─────────────────────────────┐  │
              │ │ 📅 15 janvier               │  │
              │ │ 📝 Brouillon                │  │
              │ │                              │  │
              │ │ Travail sur authent...      │  │
              │ └─────────────────────────────┘  │
              └──────────────────────────────────┘
                        ↓
              User Clicks on Journal #1:
              selectedJournal = Journal(101)
                        ↓
              API Call #3:
              GET /api/journals/101
              → Show journal details + comments
                        ↓
              User Types Comment:
              "Très bon travail, continue!"
                        ↓
              API Call #4:
              POST /api/comments/
              {
                journal_id: 101,
                content: "Très bon travail, continue!"
              }
                        ↓
              Backend Inserts Comment:
              INSERT INTO comments
              (journal_id, author_id, content, created_at)
              VALUES (101, 2, "Très bon travail...", NOW())
                        ↓
              Frontend Shows:
              ┌────────────────────────────────┐
              │ Détails du journal             │
              │ Date: 14 janvier 2025          │
              │ Statut: Soumis                 │
              │ Description: ...               │
              │                                 │
              │ Commentaires (1)               │
              │ ┌────────────────────────────┐ │
              │ │ Maître d Apprentissage     │ │
              │ │ 14/01/2025                 │ │
              │ │ Très bon travail, continue!│ │
              │ └────────────────────────────┘ │
              │                                 │
              │ [Ajouter un commentaire...]    │
              └────────────────────────────────┘
```

---

## 🚫 Flux de Sécurité - Tentative d'Accès Non Autorisé

```
MAITRE D'APPRENTISSAGE (ID 2):
  Essaie d'accéder à apprenti 99 (pas assigné):
  GET /api/journals/apprenti/99
                        ↓
              Backend Processing:
              ┌─────────────────────────────────────────┐
              │ 1. JWT Validation ✅                    │
              │    current_user = User(2, MAITRE_APPR)  │
              │ 2. Call: _can_access_apprenti(99, user) │
              │    → Check if current_user is MAITRE    │
              │    → Call: get_apprentis_ids_for_ma(2)  │
              │      SELECT apprenti_id                 │
              │      FROM apprenti_responsable          │
              │      WHERE responsable_id = 2           │
              │      RESULTS: [16, 17, 18, ...]        │
              │    → Verify: 99 in [16, 17, 18]?       │
              │    ❌ NO! Permission DENIED             │
              │ 3. Raise PermissionError                │
              │    ❌ Access Forbidden                  │
              └─────────────────────────────────────────┘
                        ↓
              Response to Frontend (403):
              {
                "detail": "Accès refusé aux journaux de cet apprenti"
              }
                        ↓
              Frontend Shows Error:
              ┌──────────────────────────────────┐
              │ ❌ Impossible de charger les     │
              │    journaux                      │
              │                                   │
              │ Accès refusé aux journaux de     │
              │ cet apprenti                     │
              └──────────────────────────────────┘
```

---

## 🎯 Les 4 Points de Sécurité Critiques

```
┌──────────────────────────────────────────────────────────────┐
│ POINT 1: ASSIGNMENT CREATION (POST /api/relations/)         │
├──────────────────────────────────────────────────────────────┤
│ Vérification: current_user.role == COORDINATRICE             │
│ Résultat: ❌ Seule la coordinatrice peut assigner           │
└──────────────────────────────────────────────────────────────┘
                             ↓
┌──────────────────────────────────────────────────────────────┐
│ POINT 2: JOURNAL CREATION (POST /api/journals/)             │
├──────────────────────────────────────────────────────────────┤
│ Vérification: apprenti_id == current_user.id                │
│ Résultat: ❌ L'apprenti crée que son propre journal         │
└──────────────────────────────────────────────────────────────┘
                             ↓
┌──────────────────────────────────────────────────────────────┐
│ POINT 3: PERMISSION CHECK (get_apprentis_ids_for_ma)        │
├──────────────────────────────────────────────────────────────┤
│ Vérification: apprenti_id in [ma's apprenti ids]            │
│ Résultat: ❌ Le MA ne voit que ses apprentis assignés      │
└──────────────────────────────────────────────────────────────┘
                             ↓
┌──────────────────────────────────────────────────────────────┐
│ POINT 4: JWT VALIDATION (Every request)                     │
├──────────────────────────────────────────────────────────────┤
│ Vérification: Token válido + not revoked                    │
│ Résultat: ❌ Pas d'accès sans authentification              │
└──────────────────────────────────────────────────────────────┘
```

---

## 📊 Matrice de Permissions

```
                    │ Créer  │ Voir Ses  │ Voir Les  │ Commenter │
                    │Relation│ Journaux  │ Journaux  │           │
────────────────────┼────────┼───────────┼───────────┼───────────┤
Coordinatrice       │  ✅    │    N/A    │    ✅     │    ✅     │
MA #2               │   ❌   │    N/A    │    ✅*    │    ✅*    │
                    │        │           │ (*ses appr│(*ses appr │
Apprenti #16        │   ❌   │    ✅     │    ❌     │    ?      │
Apprenti #99        │   ❌   │    ✅     │    ❌     │    ?      │
────────────────────┼────────┼───────────┼───────────┼───────────┤

* = Uniquement les apprentis assignés (vérification get_apprentis_ids_for_ma)
✅ = Autorisé
❌ = Refusé
? = À vérifier dans le code (probablement refusé)
```

---

## 🔄 Diagramme de Dépendances

```
├── Frontend (React)
│   ├── MADashboard.jsx
│   │   ├── getResponsableApprentis(token, user.id)
│   │   │   └── GET /api/relations/responsable/{id}/apprentis
│   │   │       └── Backend: get_responsable_apprentis()
│   │   │           └── Repository: SELECT FROM apprenti_responsable
│   │   │
│   │   └── JournalsList.jsx
│   │       ├── getApprentiJournals(apprentiId, token)
│   │       │   └── GET /api/journals/apprenti/{id}
│   │       │       └── Backend: list_journals_by_apprenti()
│   │       │           ├── _can_access_apprenti()  ← Permission check
│   │       │           │   └── get_apprentis_ids_for_ma()  ← Query
│   │       │           │
│   │       │           └── journal_repository.list_by_apprenti()
│   │       │               └── SELECT FROM journals_formation
│   │       │
│   │       └── createComment(content, journal_id, token)
│   │           └── POST /api/comments/
│   │
│   └── DragDropAssignRelation.jsx
│       └── createRelation(payload, token)
│           └── POST /api/relations/
│               └── Backend: assign_relation()
│                   ├── Verify current_user is COORDINATRICE
│                   └── add_apprenti_responsable()
│
├── Backend (FastAPI)
│   ├── routes/relations.py
│   │   ├── POST /api/relations/ → relation_service.assign_relation()
│   │   └── GET /api/relations/responsable/{id}/apprentis
│   │
│   ├── routes/journals.py
│   │   ├── GET /api/journals/apprenti/{id}
│   │   └── GET /api/journals/{id}
│   │
│   ├── services/relation_service.py
│   │   └── assign_relation() → validate & call repository
│   │
│   ├── services/journal_service.py
│   │   ├── list_journals_by_apprenti()
│   │   │   └── _can_access_apprenti()
│   │   │       └── get_apprentis_ids_for_ma()
│   │   │
│   │   └── Enrich with template info
│   │
│   └── repositories/sql_repositories.py
│       ├── get_apprentis_ids_for_ma(ma_id) → [apprenti_ids]
│       ├── add_apprenti_responsable() → INSERT
│       ├── get_responsable_apprentis() → [Users]
│       └── journal_repository.list_by_apprenti() → [Journals]
│
└── Database (PostgreSQL)
    ├── users table
    ├── apprenti_responsable (N-to-N)
    ├── journals_formation
    └── comments
```

**Voilà! Une visualisation complète du workflow! 🎨**
