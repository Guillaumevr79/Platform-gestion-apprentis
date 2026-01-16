# 📁 Structure des Fichiers - Où se trouve chaque logique?

## 🏗️ Architecture générale

```
projet-sigl-v2/
├── backend/
│   └── app/
│       ├── db/
│       │   └── sql_models.py          ← Les modèles ORM (User, JournalDeFormation, apprenti_responsable)
│       ├── repositories/
│       │   └── sql_repositories.py    ← Accès BD (get_apprentis_ids_for_ma, add_apprenti_responsable)
│       ├── services/
│       │   ├── relation_service.py    ← Logique d'assignation
│       │   └── journal_service.py     ← Logique des journaux + permissions
│       ├── routes/
│       │   ├── relations.py           ← Endpoints /api/relations/*
│       │   └── journals.py            ← Endpoints /api/journals/*
│       └── main.py                    ← Initialisation du service
├── frontend/
│   └── src/
│       ├── api/
│       │   ├── relations.js           ← API calls pour relations
│       │   └── journals.js            ← API calls pour journaux
│       ├── components/
│       │   ├── dashboard/
│       │   │   ├── DragDropAssignRelation.jsx  ← Assignation drag-drop
│       │   │   └── UnassignRelations.jsx       ← Vue des relations existantes
│       │   └── MA/
│       │       ├── MADashboard.jsx             ← Dashboard principal du MA
│       │       └── JournalsList.jsx            ← Liste des journaux
│       └── pages/
│           └── CoordinatriceRelationsPage.jsx ← Page assignation
```

---

## 📋 Fichiers clés et leur rôle

### **1. Backend - Models (BD)**

#### File: `backend/app/db/sql_models.py`

```python
# ✅ User model
class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True)
    role = Column(SQLEnum(UserRole))  # MAITRE_APPRENTISSAGE, APPRENTI, etc.
    # Relation pour voir les apprentis
    apprentis_relations = relationship(
        "User",
        secondary="apprenti_responsable_table",
        foreign_keys="[apprenti_responsable_table.c.responsable_id]",
        primaryjoin="User.id == apprenti_responsable_table.c.responsable_id",
        secondaryjoin="User.id == apprenti_responsable_table.c.apprenti_id"
    )

# ✅ Journal model
class JournalDeFormation(Base):
    __tablename__ = 'journals_formation'
    id = Column(Integer, primary_key=True)
    apprenti_id = Column(Integer, ForeignKey('users.id'))  # ← Lien vers apprenti
    template_id = Column(Integer, ForeignKey('journal_template.id'))

# ✅ N-to-N table
apprenti_responsable_table = Table(
    'apprenti_responsable',
    Base.metadata,
    Column('apprenti_id', Integer, ForeignKey('users.id'), primary_key=True),
    Column('responsable_id', Integer, ForeignKey('users.id'), primary_key=True),
    Column('relation_type', String(50)),  # 'maitre', 'tuteur', 'rh'
    Column('created_at', DateTime, default=datetime.utcnow)
)
```

**Rôle**: Définit la structure BD + relations ORM
**Clé**: `apprenti_responsable_table` = la table N-to-N qui relie apprentis et responsables

---

### **2. Backend - Repository (Accès BD)**

#### File: `backend/app/repositories/sql_repositories.py`

```python
class UserRepository:
    # ✅ Récupère les apprentis assignés à un MA
    def get_apprentis_ids_for_ma(self, ma_id: int) -> List[int]:
        """
        🔑 FONCTION CRITIQUE
        - Query directe sur la table N-to-N apprenti_responsable
        - Retourne la liste des IDs d'apprentis assignés au MA
        - Utilisée dans: _can_access_apprenti() pour les permissions
        """
        stmt = select(apprenti_responsable_table.c.apprenti_id).where(
            apprenti_responsable_table.c.responsable_id == ma_id
        )
        result = self.db.execute(stmt)
        return [row[0] for row in result.fetchall()]

    # ✅ Crée une relation apprenti ↔ responsable
    def add_apprenti_responsable(self, user_id: str, apprenti_id: str, relation_type: str):
        """
        Insère une ligne dans apprenti_responsable
        Utilisée par: relation_service.assign_relation()
        """
        stmt = insert(apprenti_responsable_table).values(
            responsable_id=int(user_id),
            apprenti_id=int(apprenti_id),
            relation_type=relation_type,
            created_at=datetime.utcnow()
        )
        self.db.execute(stmt)
        self.db.commit()

    # ✅ Récupère tous les apprentis d'un responsable (avec relations)
    def get_responsable_apprentis(self, responsable_id: str) -> List[User]:
        """
        Retourne les User objects complets pour tous les apprentis
        Utilisée par: /api/relations/responsable/{id}/apprentis
        """
        stmt = select(User).join(
            apprenti_responsable_table,
            User.id == apprenti_responsable_table.c.apprenti_id
        ).where(
            apprenti_responsable_table.c.responsable_id == int(responsable_id)
        )
        result = self.db.execute(stmt)
        return result.scalars().all()
```

**Rôle**: Accès DIRECT à la base de données
**Importance**: Ces 3 méthodes sont LA BASE du workflow

---

### **3. Backend - Services (Logique métier)**

#### File: `backend/app/services/relation_service.py`

```python
class RelationService:
    async def assign_relation(self, apprenti_id, responsable_id, relation_type, assigned_by):
        """
        🔑 CRÉER UNE RELATION
        - Vérifie que c'est la COORDINATRICE qui fait l'opération
        - Vérifie les rôles (apprenti = APPRENTI, responsable = MAITRE_APPRENTISSAGE)
        - Empêche un apprenti d'avoir 2 "maitre" ou 2 "tuteur"
        - Appelle: repository.add_apprenti_responsable()
        """
        # 1. Vérification
        assigner = self.user_repository.get_by_id(assigned_by)
        if not assigner or assigner.role != UserRole.COORDINATRICE:
            return None, "Seule une coordinatrice peut assigner des relations"
        
        # 2. Validation des rôles
        apprenti = self.user_repository.get_by_id(apprenti_id)
        responsable = self.user_repository.get_by_id(responsable_id)
        if apprenti.role != UserRole.APPRENTI:
            return None, "L'utilisateur doit être un apprenti"
        
        # ... plus de validations ...
        
        # 3. Créer la relation via repository
        updated = self.user_repository.add_apprenti_responsable(
            responsable_id, apprenti_id, relation_type
        )
```

**Rôle**: Logique métier d'assignation + validations
**Workflow**: Coordinatrice → API → Service → Repository → BD

---

#### File: `backend/app/services/journal_service.py`

```python
class JournalService:
    async def list_journals_by_apprenti(self, apprenti_id, current_user, skip, limit):
        """
        🔑 RÉCUPÉRER LES JOURNAUX D'UN APPRENTI
        - Vérifie les permissions via _can_access_apprenti()
        - Appelle le repository pour les journaux
        """
        # ✅ VÉRIFICATION DES PERMISSIONS
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé")
        
        # ✅ RETOURNER LES JOURNAUX
        journals = self.journal_repository.list_by_apprenti(apprenti_id, skip, limit)
        return journals

    def _can_access_apprenti(self, apprenti_id, current_user) -> bool:
        """
        🔑 VÉRIFICATION DE PERMISSION
        C'est ici que la magie opère!
        """
        if current_user.role == UserRole.APPRENTI:
            return apprenti_id == current_user.id

        # ← CASE MA
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            # Récupère les apprentis assignés au MA
            apprenti_ids = self.user_repository.get_apprentis_ids_for_ma(current_user.id)
            # [16, 17, ...] pour MA avec ID 2
            
            # ← VÉRIFICATION
            return apprenti_id in apprenti_ids
            # Si apprenti_id = 16 et apprenti_ids = [16, 17] → ✅ TRUE
            # Si apprenti_id = 99 et apprenti_ids = [16, 17] → ❌ FALSE

        if current_user.role == UserRole.COORDINATRICE:
            return True  # Tout voir

        return False
```

**Rôle**: Logique des journaux + **PERMISSIONS STRICTES**
**Critique**: C'est ici que le MA est bloqué s'il essaie d'accéder à un apprenti qui ne lui est pas assigné

---

### **4. Backend - Routes (API)**

#### File: `backend/app/routes/relations.py`

```python
@router.post("/", response_model=UserRelationResponse)
async def create_relation(
    relation_data: UserRelationCreate,
    current_user = Depends(get_current_user),
    relation_service: RelationService = Depends(get_relation_service)
):
    """
    POST /api/relations/
    Endpoint: Créer une relation
    Utilisateur: COORDINATRICE
    Appelle: relation_service.assign_relation()
    """
    relation, message = await relation_service.assign_relation(...)
    if not relation:
        raise HTTPException(status_code=400, detail=message)
    return relation

@router.get("/responsable/{responsable_id}/apprentis", response_model=List[User])
async def get_responsable_apprentis(
    responsable_id: str,
    current_user = Depends(get_current_user),
    relation_service: RelationService = Depends(get_relation_service)
):
    """
    GET /api/relations/responsable/{id}/apprentis
    Endpoint: Récupérer mes apprentis assignés
    Utilisateur: MA
    Appelle: repository.get_responsable_apprentis()
    """
    responsables = await relation_service.get_responsable_apprentis(
        responsable_id=responsable_id,
        requesting_user_id=str(current_user.id)
    )
    return responsables
```

**Rôle**: Endpoints HTTP
**Flux**: Request → Dependency Injection → Service → Repository → Response

---

#### File: `backend/app/routes/journals.py`

```python
@router.get("/apprenti/{apprenti_id}", response_model=List[JournalResponse])
async def list_journals_by_apprenti(
    apprenti_id: int,
    skip: int = Query(0),
    limit: int = Query(100),
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    GET /api/journals/apprenti/{apprenti_id}
    Endpoint: Récupérer les journaux d'un apprenti
    Utilisateur: MA, COORDINATRICE, APPRENTI (self)
    Appelle: journal_service.list_journals_by_apprenti()
    """
    journals = await journal_service.list_journals_by_apprenti(
        apprenti_id, current_user, skip, limit
    )
    return journals
```

**Rôle**: La porte d'entrée
**Sécurité**: `current_user` est vérifié via JWT + le service fait les permissions

---

### **5. Frontend - API Calls**

#### File: `frontend/src/api/relations.js`

```javascript
export function getResponsableApprentis(token, responsableId) {
  // Appel simple pour récupérer les apprentis
  return apiFetch(`/relations/responsable/${responsableId}/apprentis`, { token });
}

export function createRelation(token, payload) {
  // Créer une relation
  return apiFetch("/relations/", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}
```

**Rôle**: Bridge entre React et API backend
**Utilisation**: Appelés par les composants React

---

#### File: `frontend/src/api/journals.js`

```javascript
export function getApprentiJournals(apprentiId, token) {
  // Récupérer les journaux d'un apprenti
  return apiFetch(`/journals/apprenti/${apprentiId}`, { token });
}

export function getMyJournals(token) {
  // Mes propres journaux
  return apiFetch('/journals/my-journals', { token });
}
```

**Rôle**: Accès aux journaux
**Important**: Même endpoint, permissions différentes selon le rôle!

---

### **6. Frontend - Composants**

#### File: `frontend/src/components/MA/MADashboard.jsx`

```jsx
const MADashboard = () => {
  const { user, token } = useAuth();
  const [apprentis, setApprentis] = useState([]);
  const [selectedApprenti, setSelectedApprenti] = useState(null);
  const [activeTab, setActiveTab] = useState('apprentis');

  // ✅ Charger mes apprentis au montage
  useEffect(() => {
    if (token && user) {
      loadApprentis();
    }
  }, [token, user]);

  const loadApprentis = async () => {
    // GET /api/relations/responsable/{user.id}/apprentis
    const mesApprentis = await getResponsableApprentis(token, user.id);
    setApprentis(mesApprentis);
    
    // Sélectionner le premier par défaut
    if (mesApprentis?.length > 0) {
      setSelectedApprenti(mesApprentis[0]);
    }
  };

  return (
    <div>
      <h2>Suivi des Apprentis</h2>
      
      {/* ✅ Dropdown pour changer d'apprenti */}
      <select onChange={(e) => {
        const apprenti = apprentis.find(a => a.id.toString() === e.target.value);
        setSelectedApprenti(apprenti);
      }}>
        {apprentis.map(a => (
          <option key={a.id} value={a.id}>
            {a.first_name} {a.last_name}
          </option>
        ))}
      </select>

      {/* ✅ Onglets */}
      <div className="tabs">
        {activeTab === 'journals' && (
          <JournalsList apprentiId={selectedApprenti.id} token={token} />
        )}
      </div>
    </div>
  );
};
```

**Rôle**: Dashboard principal du MA
**Flux**:
1. Charge les apprentis via `getResponsableApprentis()`
2. L'utilisateur sélectionne un apprenti
3. Affiche le composant `JournalsList` avec cet apprenti
4. `JournalsList` charge les journaux de cet apprenti

---

#### File: `frontend/src/components/MA/JournalsList.jsx`

```jsx
const JournalsList = ({ apprentiId, token }) => {
  const [journals, setJournals] = useState([]);
  const [selectedJournal, setSelectedJournal] = useState(null);

  // ✅ Charger les journaux dès que apprentiId change
  useEffect(() => {
    if (token && apprentiId) {
      loadJournals();
    }
  }, [apprentiId, token]);

  const loadJournals = async () => {
    // GET /api/journals/apprenti/{apprentiId}
    const data = await getApprentiJournals(apprentiId, token);
    setJournals(data);
  };

  return (
    <div>
      <h2>Journaux de formation ({journals.length})</h2>
      
      {/* ✅ Grid de journaux */}
      <div className="journals-grid">
        {journals.map(journal => (
          <div 
            key={journal.id} 
            className="journal-card"
            onClick={() => setSelectedJournal(journal)}
          >
            <div className="journal-date">📅 {journal.date}</div>
            <div className="journal-status">{journal.status}</div>
          </div>
        ))}
      </div>

      {/* ✅ Détails du journal sélectionné */}
      {selectedJournal && (
        <div className="journal-detail">
          <h3>Détails</h3>
          <p>{selectedJournal.description}</p>
          
          {/* ✅ Commentaires */}
          <div className="comments-section">
            <h4>Commentaires</h4>
            <div className="comments-list">
              {comments.map(c => (
                <div key={c.id} className="comment">
                  <strong>{c.author?.prenom}</strong>
                  <p>{c.content}</p>
                </div>
              ))}
            </div>
            
            {/* ✅ Ajouter un commentaire */}
            <form onSubmit={handleAddComment}>
              <textarea 
                placeholder="Ajouter un commentaire..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
              />
              <button type="submit">Soumettre</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
```

**Rôle**: Liste des journaux + détails + commentaires
**Flux**:
1. Reçoit `apprentiId` de `MADashboard`
2. Appelle `getApprentiJournals(apprentiId)` via API
3. Affiche les journaux
4. Utilisateur clique sur un journal
5. Charge les commentaires
6. Peut ajouter des commentaires

---

#### File: `frontend/src/pages/CoordinatriceRelationsPage.jsx`

```jsx
export function CoordinatriceRelationsPage() {
  const [activeTab, setActiveTab] = useState('assign');

  return (
    <div className="coordinator-page">
      <h1>Gestion des Relations</h1>
      
      <div className="tabs">
        <button 
          className={activeTab === 'assign' ? 'active' : ''}
          onClick={() => setActiveTab('assign')}
        >
          ✚ Assigner des responsables
        </button>
        <button 
          className={activeTab === 'unassign' ? 'active' : ''}
          onClick={() => setActiveTab('unassign')}
        >
          ✗ Désassigner des responsables
        </button>
      </div>

      <div className="content">
        {activeTab === 'assign' && (
          <DragDropAssignRelation />
        )}
        {activeTab === 'unassign' && (
          <UnassignRelations />
        )}
      </div>
    </div>
  );
}
```

**Rôle**: Interface coordinatrice pour assigner/désassigner
**Flux**: Glisse-dépose → API POST → BD

---

#### File: `frontend/src/components/dashboard/DragDropAssignRelation.jsx`

```jsx
export default function DragDropAssignRelation({ version }) {
  const { token } = useAuth();
  const [selectedApprentis, setSelectedApprentis] = useState([]);
  const [selectedResponsables, setSelectedResponsables] = useState([]);

  const handleDropSubmit = async () => {
    // Pour chaque combinaison apprenti × responsable
    for (const apprenti of selectedApprentis) {
      for (const responsable of selectedResponsables) {
        const payload = {
          apprenti_id: apprenti.id,
          responsable_id: responsable.id,
          relation_type: getRoleToRelationType(responsable.role)
          // tuteur_pedagogique → "tuteur"
          // maitre_apprentissage → "maitre"
        };

        // POST /api/relations/
        await createRelation(token, payload);
      }
    }
  };

  return (
    <div className="drag-drop-container">
      {/* UI pour drag-drop */}
      <div className="apprentis-pool">{apprentis}</div>
      <div className="responsables-pool">{responsables}</div>
      <button onClick={handleDropSubmit}>Créer les relations</button>
    </div>
  );
}
```

**Rôle**: Interface drag-drop pour assigner
**Magique**: Glisse apprentis + responsables → Click → Crée N relations

---

## 🔄 Flux Complet Visualisé

```
┌────────────────────────────────────────────────────────────────┐
│                  COORDINATRICE                                 │
│              (CoordinatriceRelationsPage)                      │
│                                                                 │
│    Glisse: Apprenti 16 + MA 2 → Relation "maitre"            │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ⬇️ POST /api/relations/
                     
┌────────────────────────────────────────────────────────────────┐
│              BACKEND - ROUTE (relations.py)                     │
│                                                                 │
│              @router.post("/")                                 │
│              async def create_relation(...)                    │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ⬇️ Appelle
                     
┌────────────────────────────────────────────────────────────────┐
│           BACKEND - SERVICE (relation_service.py)              │
│                                                                 │
│           async def assign_relation(...)                       │
│           - Vérifie coordinatrice ✅                           │
│           - Vérifie apprenti/responsable ✅                    │
│           - Vérifie rôles ✅                                   │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ⬇️ Appelle
                     
┌────────────────────────────────────────────────────────────────┐
│         BACKEND - REPOSITORY (sql_repositories.py)             │
│                                                                 │
│         def add_apprenti_responsable(...)                      │
│         INSERT INTO apprenti_responsable (...) ✅              │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ⬇️ Persist to
                     
┌────────────────────────────────────────────────────────────────┐
│                   POSTGRESQL                                   │
│         apprenti_responsable (16, 2, "maitre", ...)            │
└────────────────────┬─────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ⬇️                       ⬇️
        
    SCENARIO 1:               SCENARIO 2:
    APPRENTI                  MAITRE
                              
    (apprenti@sigl.com)      (maitre@sigl.com)
         │                        │
         └──→ Crée Journal    │ Dashboard
              apprenti_id = 16 │  (charge apprentis)
              INSERT Journal   │
                               ├──→ GET /api/relations/responsable/2/apprentis
                               │    repository.get_responsable_apprentis(2)
                               │    → Retourne User(16), User(17)
                               │
                               └──→ Utilisateur sélectionne User(16)
                                    │
                                    ⬇️ JournalsList s'active
                                    
                                    GET /api/journals/apprenti/16
                                    
                                    Vérifie: _can_access_apprenti(16, MA#2)
                                    ├──→ get_apprentis_ids_for_ma(2)
                                    │    SELECT apprenti_id FROM apprenti_responsable
                                    │    WHERE responsable_id = 2
                                    │    → [16, 17, ...]
                                    │
                                    ├──→ 16 in [16, 17, ...] ? ✅ YES
                                    │
                                    └──→ SELECT * FROM journals_formation
                                         WHERE apprenti_id = 16
                                         → Journal(101), Journal(102)
                                         
                                    Frontend: Affiche les journaux ✅
```

---

## 📊 Résumé: Qui appelle qui?

| De | Vers | Méthode | Raison |
|---|---|---|---|
| **Frontend** | `/api/relations/` | POST | Créer relation |
| **Route** | `relation_service.assign_relation()` | async | Valider + créer |
| **Service** | `user_repository.add_apprenti_responsable()` | sync | INSERT BD |
| **Repository** | PostgreSQL | SQL | Persist relation |
| --- | --- | --- | --- |
| **Frontend** | `/api/relations/responsable/{id}/apprentis` | GET | Charger apprentis |
| **Route** | `relation_service.get_responsable_apprentis()` | async | Retourner apprentis |
| **Service** | `user_repository.get_responsable_apprentis()` | sync | Query BD |
| **Repository** | PostgreSQL | SQL | SELECT apprentis |
| --- | --- | --- | --- |
| **Frontend** | `/api/journals/apprenti/{id}` | GET | Charger journaux |
| **Route** | `journal_service.list_journals_by_apprenti()` | async | Retourner journaux |
| **Service** | `_can_access_apprenti()` + `get_apprentis_ids_for_ma()` | sync | Vérifier permission |
| **Repository** | PostgreSQL | SQL | SELECT apprenti_ids |
| **Service** | `journal_repository.list_by_apprenti()` | sync | Query journaux |
| **Repository** | PostgreSQL | SQL | SELECT journaux |

---

## ✅ Vérification: Tout fonctionne parce que...

1. ✅ **Models sont corrects** - `apprenti_responsable` est une N-to-N table
2. ✅ **Repository expose les bonnes méthodes** - `get_apprentis_ids_for_ma()` est clé
3. ✅ **Service valide tout** - `_can_access_apprenti()` utilise le repository
4. ✅ **Routes protègent l'accès** - JWT + current_user dependency
5. ✅ **Frontend appelle les bons endpoints** - avec les bons IDs
6. ✅ **Pas de N+1** - Query directe sur la table N-to-N

**C'EST BIEN ARCHITECTURÉ! 🏗️**
