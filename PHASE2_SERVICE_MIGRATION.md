# 🎯 Next Steps - Phase 2: Service Layer Migration

## 📊 Current Status

✅ **Phase 1 Complete**: Infrastructure & Setup

- SQLAlchemy ORM models created
- PostgreSQL configuration ready
- Repositories implemented
- Docker-compose updated
- Migration script ready
- Comprehensive documentation

---

## 🚀 Phase 2: Service Layer Adaptation (YOUR NEXT TASK)

### Task 1: Update UserService (High Priority)

**File**: `backend/app/services/user_service.py`

Current state: Uses Motor (async MongoDB driver) via UserRepository

What to do:

1. Keep the same method signatures
2. Replace Motor async calls with SQLAlchemy calls
3. Update imports to use sql_repositories.UserRepository
4. Test all methods work identically

Methods to adapt:

- `create_user()` - Creates user in database
- `get_user()` - Retrieves user by ID
- `update_user_password()` - Updates password on first login
- `delete_user()` - Deletes user
- `get_all_users()` - Lists users
- `assign_apprenti()` - N-to-N relationship management
- `reset_temp_password()` - New feature we added

Code structure stays the same, only the underlying repo calls change.

---

### Task 2: Update AuthService (High Priority)

**File**: `backend/app/services/auth_service.py`

Current state: Uses Motor via repositories

What to do:

1. Replace MongoDB queries with SQLAlchemy queries
2. JWT logic unchanged - no modifications needed there
3. Update imports to use sql_repositories
4. Test authentication flow (login, token generation, token revocation)

Methods to adapt:

- `authenticate_user()` - Verify email/password
- `create_access_token()` - JWT generation (unchanged)
- `verify_token()` - JWT verification (unchanged)
- `revoke_token()` - Add to revoked list
- `ensure_admin_user()` - Create initial admin

---

### Task 3: Create SQL-based RelationService (Medium Priority)

**File**: `backend/app/repositories/sql_repositories.py` (add methods)

Current state: MongoDB version handles user-apprenti relationships

What to do:

1. Add RelationRepository class to sql_repositories.py
2. Implement methods for N-to-N relationships
3. Methods needed:
   - `assign_apprenti_to_tuteur(tuteur_id, apprenti_id)`
   - `remove_apprenti_from_tuteur(tuteur_id, apprenti_id)`
   - `get_apprentis_for_user(user_id)`
   - `get_tuteurs_for_apprenti(apprenti_id)`

---

## 🔧 Implementation Strategy

### Step-by-Step Approach:

1. Install SQLAlchemy dependencies first
2. Update UserService methods one by one
3. Test each method with unit tests
4. Update AuthService
5. Create RelationService
6. Run full integration tests
7. Test with frontend

### Code Example - Before & After

**Before (MongoDB with Motor)**:

```python
async def get_user(self, user_id: str) -> Optional[User]:
    user_doc = await self.user_repository.get_by_id(user_id)
    if not user_doc:
        return None
    return User(**user_doc)
```

**After (PostgreSQL with SQLAlchemy)**:

```python
async def get_user(self, user_id: str) -> Optional[User]:
    user_doc = await self.user_repository.get_by_id(user_id)
    if not user_doc:
        return None
    return User(**user_doc.dict())  # Convert SQLAlchemy model to Pydantic
```

The method signature stays identical! The underlying data source just changes.

---

## 🧪 Testing Strategy

### Unit Tests

```bash
# Test repositories
pytest backend/tests/test_sql_models.py -v

# Test services (will create after updating)
pytest backend/tests/ -v -k "service"
```

### Integration Tests

```bash
# Test full auth flow
pytest backend/tests/test_auth_login.py -v

# Test user creation
pytest backend/tests/test_auth_logout.py -v
```

### Manual Testing

1. Start backend with PostgreSQL
2. Create a user via API
3. Login with that user
4. Reset password
5. Verify tokens are revoked
6. Test role-based access control

---

## 📝 Checklist for Phase 2

### UserService

- [ ] Update imports to use sql_repositories
- [ ] Keep all method signatures identical
- [ ] Replace repository calls for database operations
- [ ] Run unit tests
- [ ] Test with frontend UI

### AuthService

- [ ] Update imports to use sql_repositories
- [ ] Keep JWT logic unchanged
- [ ] Update authentication queries
- [ ] Test login flow
- [ ] Test token management

### RelationService

- [ ] Create SQL-based RelationRepository
- [ ] Implement apprenti assignment methods
- [ ] Test N-to-N relationships
- [ ] Verify tuteur can access apprentis

### Testing

- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] API endpoints work
- [ ] Frontend can communicate with backend
- [ ] Database properly persists data

---

## 🎓 Learning Resources

### SQLAlchemy Basics

```python
# Querying
users = db.query(User).all()
user = db.query(User).filter(User.email == "test@example.com").first()

# Creating
user = User(email="new@example.com", ...)
db.add(user)
db.commit()

# Updating
user.is_active = False
db.commit()

# Deleting
db.delete(user)
db.commit()

# Relationships
user.apprenti_responsable.append(apprenti)
db.commit()
```

### Async/Sync Handling

Our repositories are marked `async def` but execute synchronously within SQLAlchemy. This is compatible with FastAPI's async model because:

- FastAPI runs sync code in a thread pool
- Services call repo methods with `await` (works either way)
- Later: can upgrade to true async with `sqlalchemy[asyncio]`

---

## ⚠️ Important Notes

1. **Pydantic Models vs SQLAlchemy Models**

   - Keep Pydantic schemas in `app/schemas/`
   - Use SQLAlchemy models only in repositories
   - Convert between them at boundaries

2. **Async Compatibility**

   - Repository methods use `async def` for API compatibility
   - They execute synchronously within SQLAlchemy
   - This is fine - FastAPI handles it automatically

3. **Data Types**

   - SQLAlchemy models use database types (String, Boolean, DateTime)
   - Pydantic models use Python types (str, bool, datetime)
   - Conversion happens automatically with `.dict()` or constructors

4. **Error Handling**
   - Keep same error handling patterns
   - SQLAlchemy raises IntegrityError for unique violations
   - SQLAlchemy raises NoResultFound for missing records

---

## 📞 Getting Help

### If you get stuck:

1. Check MIGRATION_GUIDE.md for PostgreSQL setup issues
2. Check SQL_QUICK_START.md for quick reference
3. Look at test_sql_models.py for usage examples
4. Check SQLAlchemy docs: https://docs.sqlalchemy.org/

### Common Issues:

- **Import errors**: Install `pip install sqlalchemy psycopg2-binary`
- **Connection errors**: Check PostgreSQL is running
- **Type errors**: Convert SQLAlchemy models to Pydantic with `.dict()`
- **Foreign key errors**: Ensure parent objects exist before assigning

---

## 🎯 Success Criteria - Phase 2

When complete, you should be able to:

1. ✅ Start backend with `DATABASE_TYPE=postgresql`
2. ✅ Login user via API
3. ✅ Create new user
4. ✅ Delete user
5. ✅ Reset password
6. ✅ Assign apprenti to tuteur (N-to-N)
7. ✅ Access frontend without errors
8. ✅ All tests pass

---

## 🚀 Ready to Start?

1. Review UserService and AuthService current code
2. Look at sql_repositories.py methods as examples
3. Update service layer method by method
4. Test each change
5. Run full test suite
6. Commit and push to develop_test

**Good luck! You've got this! 💪**
