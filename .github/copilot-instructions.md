# AI Coding Agent Instructions for SIGL Project

**Project**: SIGL - Apprenticeship Management System  
**Stack**: FastAPI (backend) + React/Vite (frontend) + PostgreSQL  
**Current Phase**: Post-migration refinement (Phase 3+)

---

## Architecture Overview

### Database Layer Migration
- **Migrated from**: MongoDB/Motor (async) → **PostgreSQL/SQLAlchemy** (sync ORM)
- **Key Detail**: SQLAlchemy session is synchronous; therefore:
  - Repository methods are **synchronous** (no `async/await`)
  - Service methods wrap repos with `async/await` for FastAPI compatibility
  - Routes can use `async def` and `Depends()` dependency injection

### Service Initialization Pattern (in `backend/app/main.py`)
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()  # Create tables
    db = SessionLocal()
    
    # 1. Create repositories (synchronous)
    user_repo = UserRepository(db)
    auth_repo = RevokedTokenRepository(db)
    
    # 2. Create services (wrap repos)
    auth_service = AuthService(user_repo, auth_repo)
    
    # 3. Register in app.state (dependency injection)
    app.state.auth_service = auth_service
```

**Why this matters**: When adding new services, always:
1. Create repository with `db: Session` parameter
2. Create service with repository dependencies
3. Register service in `app.state` for FastAPI `Depends()`

---

## Key Database Models & Patterns

### User Model (`backend/app/db/sql_models.py`)
```python
class User(Base):
    __tablename__ = 'users'
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True)
    role = Column(SQLEnum(UserRole))  # APPRENTI, TUTEUR_PEDAGOGIQUE, etc.
    # Extended profile fields (Phase 3):
    civility, birthDate, nationality, address, city, postalCode, socialSecurityNumber
```

**N-to-N Relation**: `apprenti_responsable_table` links apprentis with their tutors/maitres/RH  
**Critical**: Always use `selectinload(User.apprentis_relations)` to avoid N+1 queries

### Repository Pattern (always synchronous)
```python
class UserRepository:
    def __init__(self, db: Session):
        self.db = db
    
    def get_by_id(self, user_id: int) -> Optional[User]:
        stmt = select(User).where(User.id == user_id)
        return self.db.execute(stmt).scalars().first()
```

Use `select()` statements, not deprecated `.query()` style.

---

## API Conventions

### Endpoint Prefix
All endpoints are under `/api` prefix (configured in routing). Full paths:
- `POST /api/auth/login`
- `GET /api/users/me`
- `PATCH /api/users/me` (profile updates)
- `GET /api/journals/my-journals`
- `GET /api/deliverables/my-deliverables`

### Common Response Pattern
```python
@router.get("/users/me")
async def get_me(current_user=Depends(get_current_user)):
    # current_user is a User ORM object
    return auth_service.serialize_user(current_user)
```

**Important**: Services include `serialize_user(user: User) -> dict` method to convert ORM objects to JSON-safe dicts (changes `_id` → `id`)

### Authentication
- Token-based with `get_current_user` dependency
- Tokens are revoked on logout (stored in `revoked_tokens` table)
- Role enum: `COORDINATRICE, TUTEUR_PEDAGOGIQUE, MAITRE_APPRENTISSAGE, INTERVENANT, RH_ENTREPRISE, APPRENTI`

---

## Frontend Structure

### Context API Pattern (`frontend/src/context/AuthContext.jsx`)
```jsx
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const login = async (email, password) => {
    const res = await fetch('http://localhost:8000/api/auth/login', {...});
    setUser(res.user); // User object from API
  };
  return <AuthContext.Provider value={{user, login, ...}}>{children}</AuthContext.Provider>;
};
```

### Auth Hook (`frontend/src/hooks/useAuth.js`)
All components use `const { user } = useAuth()` to access current user and auth methods.

### API Call Pattern
- **Base URL**: `http://localhost:8000/api` (via `VITE_API_URL` env var)
- **Headers**: `Authorization: Bearer <token>` (auto-added by most API utilities)
- **Response**: Always check `res.user` for user data after login

---

## Common Development Workflows

### Adding a New User Profile Field
1. **Database**: Add column in `backend/app/db/sql_models.py` (User model)
2. **Schema**: Update `backend/app/schemas/user.py` (Pydantic model for API)
3. **Endpoint**: Extend `PATCH /api/users/me` in `backend/app/routes/users.py`
4. **Frontend**: Add input to profile form in `frontend/src/pages/ProfilePage.jsx`

**Example**: `birthDate` field already follows this pattern (see all 7 new profile columns)

### Running Tests
```bash
# Backend tests (from root)
pytest backend/tests/

# Frontend tests
cd frontend && npm test
```

### Local Development (Docker)
```bash
# From project root
docker-compose up -d
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000/api
# Swagger docs: http://localhost:8000/docs
```

### Debugging SQLAlchemy Queries
Set `SQL_ECHO=true` in `.env` to log all SQL statements to console.

---

## Phase 3+ Context: Profile Management

**Completed**: User profile fields (civility, birthDate, nationality, address, city, postalCode, socialSecurityNumber) are persisted to PostgreSQL  
**Current State**: ApprentiDashboard and ProfilePage components display/edit these fields  
**Key Endpoint**: `PATCH /api/users/me` accepts all profile fields in update request

---

## Critical Issues & Patterns to Avoid

### ❌ Async/Sync Mismatch
**WRONG**:
```python
class UserRepository:
    async def get_by_id(self, user_id: int):  # ❌ Don't make async
        return self.db.query(User).filter(...).first()
```

**RIGHT**:
```python
class UserRepository:
    def get_by_id(self, user_id: int):  # ✅ Synchronous
        stmt = select(User).where(User.id == user_id)
        return self.db.execute(stmt).scalars().first()
```

### ❌ N+1 Queries on Relations
**WRONG**:
```python
users = self.db.query(User).all()
for user in users:
    print(user.apprentis_relations)  # ❌ N+1 queries
```

**RIGHT**:
```python
stmt = select(User).options(selectinload(User.apprentis_relations))
users = self.db.execute(stmt).scalars().all()
```

### ❌ Service Registration Omission
Always register services in `app.state` during lifespan context or they won't be available to `Depends()`.

---

## File Organization Reference

- **Backend database**: `backend/app/db/` (models, database config, migrations)
- **Repositories**: `backend/app/repositories/sql_repositories.py` (one file with all repo classes)
- **Services**: `backend/app/services/` (business logic layer)
- **Routes**: `backend/app/routes/` (FastAPI endpoints, grouped by feature)
- **Frontend components**: `frontend/src/components/` (reusable UI components)
- **Frontend pages**: `frontend/src/pages/` (full-page views like ApprentiDashboard, ProfilePage)
- **Frontend styles**: `frontend/src/styles/` (CSS files, one per major component)

---

## When in Doubt

1. **Is this a database change?** → Update `sql_models.py`, then schema, then routes
2. **Is this a new feature?** → Create service in `backend/app/services/`, register in lifespan
3. **Is this an API change?** → Update route in `backend/app/routes/`, update frontend API call
4. **Frontend styling issue?** → Check `frontend/src/styles/` for component-specific CSS
5. **Getting N+1 query errors?** → Use `selectinload()` for relationships

**Documentation files** (PHASE2_COMPLETE.md, PHASE2B_HOTFIX.md, CHECKPOINT.md) contain historical context for migration decisions.
