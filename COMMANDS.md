# 🛠️ Useful Commands Reference

## 📦 Environment Setup

```bash
# Install Python dependencies (SQL version)
pip install -r backend/requirements-sql.txt

# Or add to existing requirements.txt
pip install sqlalchemy==2.0.23 psycopg2-binary==2.9.9 alembic==1.13.1
```

## 🐘 PostgreSQL Management

### Docker-based

```bash
# Start PostgreSQL container
docker-compose up postgres -d

# Stop PostgreSQL
docker-compose down postgres

# View PostgreSQL logs
docker-compose logs postgres

# Enter PostgreSQL shell
docker-compose exec postgres psql -U sigl_user -d sigl_db

# Check PostgreSQL status
docker-compose ps postgres
```

### Local PostgreSQL (macOS)

```bash
# Install
brew install postgresql

# Start service
brew services start postgresql

# Stop service
brew services stop postgresql

# Create database and user
createdb sigl_db
createuser sigl_user -P  # Enter password: sigl_password

# Enter database shell
psql -U sigl_user -d sigl_db
```

### Inside PostgreSQL Shell

```sql
-- List all users
\du

-- List all databases
\l

-- Connect to database
\c sigl_db

-- List tables
\dt

-- Check users table
SELECT * FROM users;

-- Count users
SELECT COUNT(*) FROM users;

-- View user roles
SELECT id, email, role FROM users;

-- Exit
\q
```

## 🚀 Application Startup

### Using Docker Compose

```bash
# Start everything
docker-compose up -d

# Start specific service
docker-compose up -d backend
docker-compose up -d frontend
docker-compose up -d postgres

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs postgres

# Stop services
docker-compose down

# Rebuild images
docker-compose build
```

### Local Development

```bash
# Start backend (from backend directory)
uvicorn app.main:app --reload --port 8000

# Start frontend (from frontend directory)
npm install
npm run dev

# The automated way
../setup-postgres.sh
```

## 🔄 Database Initialization

```bash
# Initialize database (create tables)
python -c "from app.db.database import init_db; init_db()"

# Drop all tables (⚠️ DANGEROUS - deletes all data)
python -c "from app.db.database import drop_db; drop_db()"

# Reset database (drop then recreate)
python -c "from app.db.database import drop_db, init_db; drop_db(); init_db()"
```

## 📊 Data Migration

```bash
# Migrate from MongoDB to PostgreSQL
python backend/scripts/migrate_mongo_to_postgres.py

# Verify migration
# Inside PostgreSQL shell:
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM revoked_tokens;
```

## 🧪 Testing

### Run All Tests

```bash
cd backend
pytest tests/ -v
```

### Run Specific Test File

```bash
pytest tests/test_sql_models.py -v
pytest tests/test_auth_login.py -v
pytest tests/test_auth_logout.py -v
```

### Run Specific Test

```bash
pytest tests/test_sql_models.py::TestUserModel::test_create_user -v
```

### Run with Coverage

```bash
pytest tests/ --cov=app --cov-report=html
# View report: open htmlcov/index.html
```

### Run Tests with Specific Database

```bash
# Test with PostgreSQL
DATABASE_TYPE=postgresql pytest tests/ -v

# Test with MongoDB
DATABASE_TYPE=mongodb pytest tests/ -v
```

## 🔍 Debugging

### View SQL Queries

```bash
# Set environment variable
export SQL_ECHO=true

# Then start backend
uvicorn app.main:app --reload

# All SQL queries will be printed to console
```

### Backend API Documentation

```
http://localhost:8000/docs        # Swagger UI
http://localhost:8000/redoc       # ReDoc UI
```

### Frontend Development

```bash
cd frontend
npm run dev          # Start dev server
npm run build        # Production build
npm run lint         # Run ESLint
npm run preview      # Preview production build
```

## 📝 Git Commands

### View Status

```bash
git status
git log --oneline -10
git branch -a
```

### Check Changes

```bash
# View unstaged changes
git diff

# View staged changes
git diff --staged

# View changes in specific file
git diff backend/app/services/user_service.py
```

### Commit and Push

```bash
# Stage all changes
git add .

# Commit
git commit -m "feat: Your feature description"

# Push to remote
git push origin feature/PROJ-8-gestion-des-roles-et-permissions
```

### Sync Branches

```bash
# Update local develop_test with remote
git checkout develop_test
git pull origin develop_test

# Merge feature into develop_test
git checkout develop_test
git merge feature/PROJ-8-gestion-des-roles-et-permissions

# Push updated develop_test
git push origin develop_test
```

## 🔐 Environment Configuration

### Copy Example Config

```bash
cd backend
cp .env.postgresql.example .env
```

### Edit Configuration

```bash
# View current config
cat backend/.env

# Edit config (macOS)
nano backend/.env

# Or use VS Code
code backend/.env
```

### Key Environment Variables

```env
# Database
DATABASE_TYPE=postgresql
DATABASE_URL=postgresql://sigl_user:sigl_password@localhost:5432/sigl_db
SQL_ECHO=false

# JWT
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256

# Server
DEBUG=false
PORT=8000
```

## 📚 Documentation Navigation

```bash
# View quick start guide
cat SQL_QUICK_START.md

# View detailed migration guide
cat MIGRATION_GUIDE.md

# View complete roadmap
cat SQL_MIGRATION_ROADMAP.md

# View Phase 2 instructions
cat PHASE2_SERVICE_MIGRATION.md

# View checkpoint
cat CHECKPOINT.md
```

## 🐛 Troubleshooting

### PostgreSQL Connection Issues

```bash
# Test connection from bash
psql postgresql://sigl_user:sigl_password@localhost:5432/sigl_db

# Check PostgreSQL is running
docker-compose ps postgres

# View PostgreSQL logs
docker-compose logs postgres

# Check port is available
lsof -i :5432
```

### Backend Won't Start

```bash
# Check Python version
python --version

# Check dependencies installed
pip list | grep sqlalchemy

# Install missing dependencies
pip install -r requirements-sql.txt

# View backend logs
docker-compose logs backend

# Or run directly
uvicorn app.main:app --reload
```

### Frontend Won't Connect to Backend

```bash
# Check backend is running
curl http://localhost:8000/docs

# Check API URL in frontend config
grep VITE_API_URL frontend/vite.config.js

# Check environment variable
echo $VITE_API_URL

# Check CORS configuration
curl -H "Origin: http://localhost:5173" http://localhost:8000/
```

### Database Lock Issues

```bash
# Drop and recreate database
docker-compose exec postgres psql -U sigl_user -d sigl_db -c "DROP TABLE IF EXISTS users CASCADE;"
docker-compose exec postgres psql -U sigl_user -d sigl_db -c "DROP TABLE IF EXISTS revoked_tokens CASCADE;"

# Or reset entire database
python -c "from app.db.database import drop_db, init_db; drop_db(); init_db()"
```

## 📊 Monitoring and Inspection

### View All Users

```bash
# From PostgreSQL shell
SELECT id, email, first_name, last_name, role, created_at FROM users;

# Or via Python
python -c "
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.db.sql_models import User

engine = create_engine('postgresql://sigl_user:sigl_password@localhost:5432/sigl_db')
Session = sessionmaker(bind=engine)
session = Session()
for user in session.query(User).all():
    print(f'{user.email} ({user.role})')
"
```

### Check Revoked Tokens

```sql
SELECT id, user_id, revoked_at, expires_at FROM revoked_tokens;
SELECT COUNT(*) FROM revoked_tokens WHERE expires_at > NOW();
```

### Monitor Query Performance

```bash
# Start backend with query logging
export SQL_ECHO=true
uvicorn app.main:app --reload

# Look for slow queries (time > 100ms)
# Then add indexes to optimize
```

## 🔧 Maintenance

### Cleanup Expired Tokens

```python
from app.repositories.sql_repositories import RevokedTokenRepository
from app.db.database import SessionLocal

db = SessionLocal()
token_repo = RevokedTokenRepository(db)
cleaned = token_repo.cleanup_expired()
print(f"Cleaned {cleaned} expired tokens")
```

### Backup Database

```bash
# PostgreSQL backup
docker-compose exec postgres pg_dump -U sigl_user sigl_db > backup.sql

# Restore backup
docker-compose exec -T postgres psql -U sigl_user sigl_db < backup.sql
```

### Sync with Remote Repository

```bash
# Fetch all changes
git fetch origin

# Pull latest develop_test
git pull origin develop_test

# Push your branch
git push origin feature/PROJ-8-gestion-des-roles-et-permissions
```

## 💡 Useful One-Liners

```bash
# Count lines of code
find . -name "*.py" | xargs wc -l | tail -1

# Find large files
find . -size +1M -type f

# Find TODO comments
grep -r "TODO\|FIXME" backend/app --include="*.py"

# Check Python syntax
python -m py_compile backend/app/main.py

# Format code with black (if installed)
black backend/app

# Sort imports with isort (if installed)
isort backend/app
```

---

## 🎓 Quick Reference Card

| Task      | Command                                                     |
| --------- | ----------------------------------------------------------- |
| Setup     | `pip install -r requirements-sql.txt`                       |
| Start All | `docker-compose up -d`                                      |
| Backend   | `uvicorn app.main:app --reload`                             |
| Frontend  | `npm run dev`                                               |
| Tests     | `pytest tests/ -v`                                          |
| DB Shell  | `docker-compose exec postgres psql -U sigl_user -d sigl_db` |
| Logs      | `docker-compose logs -f backend`                            |
| Stop All  | `docker-compose down`                                       |
| Migrate   | `python scripts/migrate_mongo_to_postgres.py`               |

---

**Last Updated**: 2024
**Project**: SIGL PostgreSQL Migration
