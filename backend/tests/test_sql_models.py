"""
Tests for SQLAlchemy models and repositories
These tests validate the SQL database layer before service migration
"""
import pytest
import os
from datetime import datetime, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
import sys

# Add app to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../..'))

from app.db.sql_models import Base, User, RevokedToken, UserRole
from app.repositories.sql_repositories import UserRepository, RevokedTokenRepository


@pytest.fixture
def test_db():
    """Create in-memory SQLite database for testing"""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    
    session = SessionLocal()
    yield session
    session.close()


@pytest.fixture
def user_repo(test_db):
    """Create UserRepository instance"""
    return UserRepository(test_db)


@pytest.fixture
def token_repo(test_db):
    """Create RevokedTokenRepository instance"""
    return RevokedTokenRepository(test_db)


class TestUserModel:
    """Test User ORM model"""
    
    @pytest.mark.asyncio
    async def test_create_user(self, user_repo):
        """Test creating a user"""
        user = await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        assert user.email == "test@example.com"
        assert user.first_name == "Test"
        assert user.role == UserRole.APPRENTI
        assert user.id is not None

    @pytest.mark.asyncio
    async def test_get_user_by_email(self, user_repo):
        """Test retrieving user by email"""
        await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        user = await user_repo.get_by_email("test@example.com")
        assert user is not None
        assert user.email == "test@example.com"

    @pytest.mark.asyncio
    async def test_get_user_by_id(self, user_repo):
        """Test retrieving user by ID"""
        created = await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        user = await user_repo.get_by_id(created.id)
        assert user is not None
        assert user.id == created.id

    @pytest.mark.asyncio
    async def test_list_all_users(self, user_repo):
        """Test listing all users"""
        for i in range(3):
            await user_repo.create(
                email=f"user{i}@example.com",
                first_name=f"User{i}",
                last_name="Test",
                role=UserRole.APPRENTI,
                hashed_password="hashedpassword123"
            )
        
        users = await user_repo.list_all()
        assert len(users) == 3

    @pytest.mark.asyncio
    async def test_list_by_role(self, user_repo):
        """Test listing users by role"""
        await user_repo.create(
            email="coordinatrice@example.com",
            first_name="Coord",
            last_name="User",
            role=UserRole.COORDINATRICE,
            hashed_password="hashedpassword123"
        )
        
        await user_repo.create(
            email="apprenti@example.com",
            first_name="Apprenti",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        coord_users = await user_repo.list_by_role(UserRole.COORDINATRICE)
        assert len(coord_users) == 1
        assert coord_users[0].role == UserRole.COORDINATRICE

    @pytest.mark.asyncio
    async def test_update_password(self, user_repo):
        """Test updating user password"""
        created = await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="oldpassword"
        )
        
        updated = await user_repo.update_password(created.id, "newpassword")
        assert updated.hashed_password == "newpassword"
        assert updated.first_login_done is True

    @pytest.mark.asyncio
    async def test_update_temp_password(self, user_repo):
        """Test updating temporary password"""
        created = await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        updated = await user_repo.update_temp_password(created.id, "temppass123")
        assert updated.temp_password == "temppass123"
        assert updated.temp_password_set_at is not None

    @pytest.mark.asyncio
    async def test_delete_user(self, user_repo):
        """Test deleting user"""
        created = await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        deleted = await user_repo.delete(created.id)
        assert deleted is True
        
        retrieved = await user_repo.get_by_id(created.id)
        assert retrieved is None

    @pytest.mark.asyncio
    async def test_update_active_status(self, user_repo):
        """Test updating user active status"""
        created = await user_repo.create(
            email="test@example.com",
            first_name="Test",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        updated = await user_repo.update_active_status(created.id, False)
        assert updated.is_active is False

    @pytest.mark.asyncio
    async def test_count_all(self, user_repo):
        """Test counting users"""
        for i in range(5):
            await user_repo.create(
                email=f"user{i}@example.com",
                first_name=f"User{i}",
                last_name="Test",
                role=UserRole.APPRENTI,
                hashed_password="hashedpassword123"
            )
        
        count = await user_repo.count_all()
        assert count == 5


class TestRevokedTokenModel:
    """Test RevokedToken ORM model"""
    
    @pytest.mark.asyncio
    async def test_add_revoked_token(self, token_repo):
        """Test adding revoked token"""
        token_str = "jwt_token_12345"
        expires_at = datetime.utcnow() + timedelta(days=1)
        
        token = await token_repo.add(token_str, "user123", expires_at)
        
        assert token.token == token_str
        assert token.user_id == "user123"
        assert token.revoked_at is not None

    @pytest.mark.asyncio
    async def test_is_revoked(self, token_repo):
        """Test checking if token is revoked"""
        token_str = "jwt_token_12345"
        expires_at = datetime.utcnow() + timedelta(days=1)
        
        await token_repo.add(token_str, "user123", expires_at)
        
        is_revoked = await token_repo.is_revoked(token_str)
        assert is_revoked is True
        
        is_revoked = await token_repo.is_revoked("nonexistent_token")
        assert is_revoked is False

    @pytest.mark.asyncio
    async def test_get_by_token(self, token_repo):
        """Test retrieving revoked token"""
        token_str = "jwt_token_12345"
        expires_at = datetime.utcnow() + timedelta(days=1)
        
        added = await token_repo.add(token_str, "user123", expires_at)
        
        retrieved = await token_repo.get_by_token(token_str)
        assert retrieved is not None
        assert retrieved.id == added.id

    @pytest.mark.asyncio
    async def test_cleanup_expired(self, token_repo):
        """Test cleaning up expired tokens"""
        # Add expired token
        expired_at = datetime.utcnow() - timedelta(days=1)
        await token_repo.add("expired_token", "user123", expired_at)
        
        # Add non-expired token
        valid_at = datetime.utcnow() + timedelta(days=1)
        await token_repo.add("valid_token", "user123", valid_at)
        
        # Clean up
        cleaned = await token_repo.cleanup_expired()
        assert cleaned == 1
        
        # Verify expired is gone
        is_revoked = await token_repo.is_revoked("expired_token")
        assert is_revoked is False


class TestUserRelationships:
    """Test N-to-N relationships between users"""
    
    @pytest.mark.asyncio
    async def test_add_apprenti_responsable(self, user_repo):
        """Test adding apprenti to tuteur"""
        tuteur = await user_repo.create(
            email="tuteur@example.com",
            first_name="Tuteur",
            last_name="User",
            role=UserRole.TUTEUR_PEDAGOGIQUE,
            hashed_password="hashedpassword123"
        )
        
        apprenti = await user_repo.create(
            email="apprenti@example.com",
            first_name="Apprenti",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        updated = await user_repo.add_apprenti_responsable(tuteur.id, apprenti.id)
        assert len(updated.apprenti_responsable) == 1
        assert updated.apprenti_responsable[0].id == apprenti.id

    @pytest.mark.asyncio
    async def test_remove_apprenti_responsable(self, user_repo):
        """Test removing apprenti from tuteur"""
        tuteur = await user_repo.create(
            email="tuteur@example.com",
            first_name="Tuteur",
            last_name="User",
            role=UserRole.TUTEUR_PEDAGOGIQUE,
            hashed_password="hashedpassword123"
        )
        
        apprenti = await user_repo.create(
            email="apprenti@example.com",
            first_name="Apprenti",
            last_name="User",
            role=UserRole.APPRENTI,
            hashed_password="hashedpassword123"
        )
        
        # Add
        await user_repo.add_apprenti_responsable(tuteur.id, apprenti.id)
        
        # Remove
        updated = await user_repo.remove_apprenti_responsable(tuteur.id, apprenti.id)
        assert len(updated.apprenti_responsable) == 0


class TestRoleEnum:
    """Test UserRole enum"""
    
    def test_all_roles_present(self):
        """Verify all required roles exist"""
        roles = [role for role in UserRole]
        
        assert UserRole.COORDINATRICE in roles
        assert UserRole.TUTEUR_PEDAGOGIQUE in roles
        assert UserRole.MAITRE_APPRENTISSAGE in roles
        assert UserRole.INTERVENANT in roles
        assert UserRole.RH_ENTREPRISE in roles
        assert UserRole.APPRENTI in roles
