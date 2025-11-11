# SQL Migration Roadmap

## Current Status: ✅ Phase 1 Complete - Infrastructure Setup

### Phase 1: Infrastructure & Setup (✅ COMPLETED)

- [x] Created SQLAlchemy ORM models (`backend/app/db/sql_models.py`)

  - User model with roles and N-to-N relationships
  - RevokedToken model for JWT management
  - Future models for Promotion, Entreprise, etc.

- [x] Created PostgreSQL configuration (`backend/app/db/database.py`)

  - Engine creation with connection pooling
  - Session management for FastAPI dependency injection
  - Database initialization functions

- [x] Created SQLAlchemy repositories (`backend/app/repositories/sql_repositories.py`)

  - UserRepository with CRUD operations
  - RevokedTokenRepository for token management
  - Async function signatures for API compatibility

- [x] Updated Docker configuration (`docker-compose.yml`)

  - Replaced MongoDB with PostgreSQL service
  - Added health check for PostgreSQL
  - Updated backend environment variables

- [x] Created migration script (`backend/scripts/migrate_mongo_to_postgres.py`)

  - Transfers users from MongoDB to PostgreSQL
  - Transfers revoked tokens
  - Error handling and rollback

- [x] Created setup documentation
  - MIGRATION_GUIDE.md with step-by-step instructions
  - setup-postgres.sh automated setup script
  - db_integration.py for flexible database switching

---

## Phase 2: Service Layer Adaptation (🚀 NEXT)

### Tasks

1. **Update UserService** → Use SQL repositories

   - Modify `backend/app/services/user_service.py`
   - Replace Motor async calls with SQLAlchemy calls
   - Maintain same method signatures

2. **Update AuthService** → Use SQL repositories

   - Modify `backend/app/services/auth_service.py`
   - Replace MongoDB queries with SQLAlchemy ORM
   - Maintain JWT logic unchanged

3. **Create RelationService SQL implementation**

   - Replace `backend/app/repositories/relation_repository.py` MongoDB version
   - Implement N-to-N apprenti_responsable relationship handling
   - Handle user_apprenti_mapping if needed

4. **Create SQL-based RelationRepository**
   - Add to `backend/app/repositories/sql_repositories.py`
   - Methods for assigning apprentis to tuteurs/maitres
   - Methods for querying relations

---

## Phase 3: Database Initialization & Testing (📋 TODO)

### Tasks

1. **Create Alembic migration framework**

   - `alembic init alembic` in backend directory
   - Create initial migration from sql_models.py
   - Set up migration versioning

2. **Create database initialization script**

   - Script to setup new PostgreSQL instance
   - Create admin user during initialization
   - Seed demo data (optional)

3. **Write unit tests with PostgreSQL**

   - Test UserRepository SQL operations
   - Test authentication flow with SQL
   - Test N-to-N relationships
   - Use pytest fixtures with PostgreSQL test database

4. **Create integration tests**
   - Full API test suite with PostgreSQL
   - Test all auth routes
   - Test user management routes
   - Test role-based access control

---

## Phase 4: Frontend Compatibility Check (✅ ASSUMED)

### Status: No changes needed

- Frontend uses REST API (same routes/responses)
- Database layer is transparent to frontend
- Session management unchanged
- JWT authentication unchanged
- Role-based routing unchanged

---

## Phase 5: Data Migration & Deployment (⚠️ CRITICAL)

### Production Checklist

- [ ] Backup MongoDB database
- [ ] Run migration script in staging environment
- [ ] Verify data integrity after migration
- [ ] Performance testing on PostgreSQL
- [ ] Plan production migration window
- [ ] Have MongoDB backup rollback plan
- [ ] Test all user flows in production environment

### Steps

1. Export MongoDB data to backup
2. Create PostgreSQL production database
3. Run migration script
4. Validation queries (count users, verify passwords work)
5. Switch backend to DATABASE_TYPE=postgresql
6. Monitor logs for errors
7. Test critical flows (login, create user, delete user)
8. Keep MongoDB running for 24-48 hours for rollback option

---

## Phase 6: Optimization & Enhancement (🔮 FUTURE)

### Performance Improvements

- [ ] Add database indexes (email, user_id on revoked_tokens)
- [ ] Implement connection pooling optimization
- [ ] Query optimization for N-to-N relationships
- [ ] Add caching layer (Redis) for frequently accessed data

### Extended Models

- [ ] Implement Promotion model
- [ ] Implement Entreprise model
- [ ] Implement JournalDeFormation model
- [ ] Implement Rapport model
- [ ] Implement NoteMensuelle model
- [ ] Add proper relationships between all entities

### Features

- [ ] Audit logging (who changed what, when)
- [ ] Soft deletes for users (is_deleted field)
- [ ] Advanced search/filtering
- [ ] Bulk operations

---

## Implementation Order (Recommended)

### Week 1: Basic Migration

1. Install dependencies
2. Set up PostgreSQL locally
3. Run migration script with MongoDB data
4. Update UserService for SQL
5. Test user creation/authentication

### Week 2: Full Service Migration

1. Update AuthService for SQL
2. Create RelationService SQL version
3. Complete integration tests
4. Performance benchmarking

### Week 3: Production Preparation

1. Create Alembic migration framework
2. Set up production database
3. Create backup/rollback procedures
4. Performance optimization
5. Production deployment plan

---

## Dependency Installation

```bash
# Current requirements
pip install sqlalchemy==2.0.23
pip install psycopg2-binary==2.9.9
pip install alembic==1.13.1

# For async SQLAlchemy (optional, future optimization)
pip install sqlalchemy[asyncio]
pip install asyncpg
```

---

## Configuration Changes

### Environment Variables

```env
# Current (MongoDB)
DATABASE_TYPE=mongodb
MONGO_URI=mongodb://localhost:27017

# New (PostgreSQL)
DATABASE_TYPE=postgresql
DATABASE_URL=postgresql://sigl_user:sigl_password@localhost:5432/sigl_db
SQL_ECHO=false
```

### Docker Compose

```yaml
# Old: mongo service
# New: postgres service
# Both can coexist during transition
```

---

## Risk Mitigation

### Risks & Mitigations

1. **Data Loss During Migration**

   - Mitigation: Automated backup script, validate record counts before/after

2. **Application Downtime**

   - Mitigation: Run migration on staging first, use blue-green deployment

3. **Performance Regression**

   - Mitigation: Benchmark current MongoDB performance, add indexes proactively

4. **Incompatible Data Format**
   - Mitigation: Data type conversion in migration script, null handling

---

## Success Metrics

- ✅ All existing tests pass with PostgreSQL backend
- ✅ User creation/login workflow works identically
- ✅ Password reset feature functions
- ✅ Role-based access control verified
- ✅ N-to-N relationships working correctly
- ✅ Performance benchmarks meet or exceed MongoDB
- ✅ Zero data loss in migration
- ✅ All API responses identical between backends

---

## Questions & Decisions

1. **Should we keep MongoDB running during transition?**

   - ✅ YES - for rollback capability, disable after 72 hours

2. **Test data: Should we migrate it?**

   - ✅ YES - use migration script for test data too

3. **When to switch default DATABASE_TYPE?**

   - After Phase 3 (testing) is complete and verified

4. **Should we support both databases simultaneously?**
   - ✅ YES - db_integration.py allows switching via ENV var

---

## Contact & Support

- Migration questions: Check MIGRATION_GUIDE.md
- Technical issues: Create issue with logs from database.py
- Data concerns: Verify migration script output
