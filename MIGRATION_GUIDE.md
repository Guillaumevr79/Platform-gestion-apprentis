# MongoDB → PostgreSQL Migration Guide

## Overview

This guide explains how to migrate your SIGL application from MongoDB to PostgreSQL using SQLAlchemy ORM.

## Files Created/Modified

### New Files

1. **`backend/app/db/database.py`** - SQLAlchemy configuration and session management
2. **`backend/app/db/sql_models.py`** - SQLAlchemy ORM models (created in previous step)
3. **`backend/app/repositories/sql_repositories.py`** - SQLAlchemy-based repositories
4. **`backend/scripts/migrate_mongo_to_postgres.py`** - Data migration script
5. **`backend/requirements-sql.txt`** - SQL database dependencies

### Modified Files

1. **`docker-compose.yml`** - Replaced MongoDB with PostgreSQL service

## Installation Steps

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements-sql.txt
# Or add to existing requirements.txt:
# sqlalchemy==2.0.23
# psycopg2-binary==2.9.9
# alembic==1.13.1
```

### 2. Update Environment Variables

Create or update `.env` in backend directory:

```env
DATABASE_URL=postgresql://sigl_user:sigl_password@localhost:5432/sigl_db
SQL_ECHO=false  # Set to true to see SQL queries
```

### 3. Start PostgreSQL

Using Docker Compose:

```bash
docker-compose up postgres
```

Or manually:

```bash
brew install postgresql
brew services start postgresql
createdb sigl_db
createuser sigl_user
psql sigl_db -c "ALTER USER sigl_user WITH PASSWORD 'sigl_password';"
```

### 4. Migrate Data (if migrating from existing MongoDB)

```bash
# Make sure MongoDB is running
docker-compose up mongo

# Run migration script
python backend/scripts/migrate_mongo_to_postgres.py
```

### 5. Initialize Database (fresh setup)

```bash
# From backend directory
python -c "from app.db.database import init_db; init_db()"
```

## Architecture Changes

### Before (MongoDB)

```
Routes → Motor Repository (async) → MongoDB
```

### After (PostgreSQL)

```
Routes → SQLAlchemy Repository (sync) → PostgreSQL
```

## Key Models

### User

- id (UUID)
- email (unique)
- first_name, last_name
- role (coordinatrice, tuteur_pedagogique, maitre_apprentissage, etc.)
- hashed_password
- temp_password (for admin password reset)
- is_active
- first_login_done
- apprenti_responsable (N-to-N relationship)
- created_at, updated_at

### RevokedToken

- id (UUID)
- token (unique)
- user_id (FK to User)
- revoked_at
- expires_at

## Async/Sync Considerations

⚠️ **Important**: SQLAlchemy repository methods use `async def` for API compatibility but execute synchronously within FastAPI's thread pool executor. To run true async SQLAlchemy:

Install: `pip install sqlalchemy[asyncio]`

Example async implementation:

```python
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

# In database.py
engine = create_async_engine("postgresql+asyncpg://...")
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession)

# In repositories
async def get_by_email(self, email: str) -> Optional[User]:
    async with self.db as session:
        stmt = select(User).where(User.email == email)
        result = await session.execute(stmt)
        return result.scalars().first()
```

## Next Steps

1. Update service layer (UserService, AuthService) to use SQL repositories
2. Create Alembic migrations for schema versioning
3. Implement N-to-N relationships (user_responsable_apprenti table)
4. Add indexes for performance optimization
5. Create comprehensive test suite with PostgreSQL

## Database Schema

See `app/db/sql_models.py` for complete ORM definition. Key tables:

- `users` - User accounts with roles
- `revoked_tokens` - JWT blacklist
- `apprenti_responsable` - N-to-N relationship (tuteur/maitre/rh ↔ apprenti)
- Future: promotions, entreprises, journals, etc.

## Troubleshooting

### Connection Errors

```python
# Test connection
from app.db.database import engine, get_db
from app.db.sql_models import User

with get_db() as db:
    users = db.query(User).all()
    print(f"Found {len(users)} users")
```

### Table Not Found

```python
from app.db.database import init_db
init_db()  # Creates all tables
```

### Clear All Data (Development Only)

```python
from app.db.database import drop_db, init_db
drop_db()
init_db()
```

## Performance Considerations

1. **Connection Pooling**: Configured with pool_size=10, max_overflow=20
2. **Health Checks**: pool_pre_ping=True verifies connections
3. **Indexes**: Consider adding to frequently queried fields
4. **N-to-N Loading**: Use eager loading for performance:
   ```python
   from sqlalchemy.orm import joinedload
   stmt = select(User).options(joinedload(User.apprenti_responsable))
   ```

## References

- SQLAlchemy Documentation: https://docs.sqlalchemy.org/
- PostgreSQL Documentation: https://www.postgresql.org/docs/
- Motor to SQLAlchemy Migration: https://github.com/sqlalchemy/sqlalchemy/wiki/Porting-from-SQLAlchemy-0.9
