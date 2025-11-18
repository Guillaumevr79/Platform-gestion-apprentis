# SQLAlchemy Migration - Quick Start

## 📋 Files Overview

### Database Layer

```
backend/app/db/
├── database.py              # SQLAlchemy engine, sessions, init functions
├── sql_models.py            # ORM models (User, RevokedToken, etc.)
└── db_integration.py        # Flexible DB backend switching (MongoDB/PostgreSQL)
```

### Repository Layer

```
backend/app/repositories/
├── sql_repositories.py      # SQLAlchemy-based CRUD operations
├── user_repository.py       # MongoDB version (legacy)
└── revoked_token_repository.py  # MongoDB version (legacy)
```

### Configuration & Setup

```
├── docker-compose.yml       # PostgreSQL container
├── backend/requirements-sql.txt   # SQL dependencies
├── backend/.env.postgresql.example  # Example environment config
├── setup-postgres.sh        # Automated setup script
└── MIGRATION_GUIDE.md       # Detailed migration instructions
```

### Documentation

```
├── SQL_MIGRATION_ROADMAP.md  # Project roadmap & phases
└── backend/scripts/
    ├── migrate_mongo_to_postgres.py  # Data migration
    └── setup_alembic.py          # Migration initialization
```

### Testing

```
backend/tests/
└── test_sql_models.py       # Unit tests for SQL models
```

---

## 🚀 Quick Start (3 minutes)

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements-sql.txt
```

### 2. Set Up Environment

```bash
cp .env.postgresql.example .env
# Edit .env if needed (most defaults work)
```

### 3. Start PostgreSQL

```bash
# Option A: Using Docker
docker-compose up postgres -d

# Option B: Using local PostgreSQL
brew install postgresql
brew services start postgresql
createdb sigl_db
createuser sigl_user -P  # Set password: sigl_password
```

### 4. Initialize Database

```bash
# From backend directory
python -c "from app.db.database import init_db; init_db()"

# Or run the automated setup
../setup-postgres.sh
```

### 5. Start Backend

```bash
# Still in backend directory
uvicorn app.main:app --reload --port 8000
```

✅ Backend should now run with PostgreSQL!

---

## 📊 Database Schema

### Users Table

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    temp_password VARCHAR(255),
    temp_password_set_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    first_login_done BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);
```

### Revoked Tokens Table

```sql
CREATE TABLE revoked_tokens (
    id UUID PRIMARY KEY,
    token TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id),
    revoked_at TIMESTAMP NOT NULL,
    expires_at TIMESTAMP NOT NULL
);
```

### Apprenti Responsable (N-to-N Junction)

```sql
CREATE TABLE apprenti_responsable (
    parent_id UUID NOT NULL REFERENCES users(id),
    child_id UUID NOT NULL REFERENCES users(id),
    PRIMARY KEY (parent_id, child_id)
);
```

---

## 🔧 Configuration

### Environment Variables

```env
# Database
DATABASE_TYPE=postgresql  # or "mongodb" for legacy
DATABASE_URL=postgresql://sigl_user:sigl_password@localhost:5432/sigl_db
SQL_ECHO=false           # Set true to log SQL queries

# JWT
SECRET_KEY=your-secret-key-change-in-production
ALGORITHM=HS256

# Server
DEBUG=false
PORT=8000
```

### Connection String Format

```
postgresql://username:password@host:port/database
```

---

## 💾 Repository Methods

### UserRepository

```python
# Create
user = await user_repo.create(
    email="user@example.com",
    first_name="John",
    last_name="Doe",
    role=UserRole.APPRENTI,
    hashed_password="hashed_pwd"
)

# Read
user = await user_repo.get_by_email("user@example.com")
user = await user_repo.get_by_id("user_id")

# Update
user = await user_repo.update_password(user_id, "new_hashed_pwd")
user = await user_repo.update_temp_password(user_id, "temp_pwd")
user = await user_repo.update_active_status(user_id, False)

# Delete
deleted = await user_repo.delete(user_id)

# List
users = await user_repo.list_all(skip=0, limit=100)
users = await user_repo.list_by_role(UserRole.APPRENTI)
count = await user_repo.count_all()

# Relations
user = await user_repo.add_apprenti_responsable(tuteur_id, apprenti_id)
user = await user_repo.remove_apprenti_responsable(tuteur_id, apprenti_id)
```

### RevokedTokenRepository

```python
# Revoke
token = await token_repo.add(token_str, user_id, expires_at)

# Check
is_revoked = await token_repo.is_revoked(token_str)

# Get
token = await token_repo.get_by_token(token_str)

# Cleanup
cleaned = await token_repo.cleanup_expired()
```

---

## 🧪 Testing

### Run SQL Model Tests

```bash
cd backend
pytest tests/test_sql_models.py -v
```

### Run Full Test Suite

```bash
pytest tests/ -v
```

### Test with Coverage

```bash
pytest tests/ --cov=app --cov-report=html
# View report in htmlcov/index.html
```

---

## 📈 Monitoring & Debugging

### View SQL Queries

Set in `.env`:

```env
SQL_ECHO=true
```

Then run:

```bash
uvicorn app.main:app --reload
```

All SQL queries will be printed to console.

### Database Shell

```bash
# Using Docker
docker-compose exec postgres psql -U sigl_user -d sigl_db

# Using local PostgreSQL
psql -U sigl_user -d sigl_db
```

### Check Users

```sql
SELECT id, email, role, created_at FROM users;
SELECT COUNT(*) FROM users;
```

---

## 🔄 Migration: MongoDB → PostgreSQL

### Automated Migration

```bash
cd backend

# Ensure MongoDB is running
docker-compose up mongo

# Run migration
python scripts/migrate_mongo_to_postgres.py
```

### Manual Verification

```sql
-- Check user count matches
SELECT COUNT(*) FROM users;

-- Check token count
SELECT COUNT(*) FROM revoked_tokens;

-- Verify no nulls in critical fields
SELECT * FROM users WHERE email IS NULL OR hashed_password IS NULL;
```

---

## 🚨 Troubleshooting

### Connection Refused

```
Error: could not translate host name "postgres" to address
```

**Solution**: Make sure PostgreSQL container is running

```bash
docker-compose ps
docker-compose up postgres -d
```

### Permission Denied

```
Error: permission denied for schema public
```

**Solution**: Verify database user permissions

```sql
GRANT ALL PRIVILEGES ON DATABASE sigl_db TO sigl_user;
GRANT ALL PRIVILEGES ON SCHEMA public TO sigl_user;
```

### Table Already Exists

```
Error: table "users" already exists
```

**Solution**: Drop and recreate

```python
from app.db.database import drop_db, init_db
drop_db()
init_db()
```

### Foreign Key Constraint Violations

```
Error: insert or update on table violates foreign key constraint
```

**Solution**: Ensure referenced user exists before creating relationships

```python
# Add apprenti first
apprenti = await repo.create(...)

# Then add to tuteur
await repo.add_apprenti_responsable(tuteur_id, apprenti.id)
```

---

## 📚 Next Steps

1. **Update Services** → Adapt UserService/AuthService to use SQL repos
2. **Run Tests** → Execute full test suite
3. **Data Migration** → Transfer existing MongoDB data if needed
4. **Performance Tuning** → Add indexes, optimize queries
5. **Production Deploy** → Set up PostgreSQL in production

---

## 📞 Support

- Documentation: See `MIGRATION_GUIDE.md`
- Roadmap: See `SQL_MIGRATION_ROADMAP.md`
- Tests: Run `pytest tests/test_sql_models.py -v`
- Issues: Check backend logs: `docker-compose logs backend`
