"""
SQLAlchemy repositories for SQL database operations.
Replaces Motor-based MongoDB repositories.
"""
from typing import Optional, List, Any
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from datetime import datetime
from app.db.sql_models import User, RevokedToken, UserRole
import secrets
import string


class UserRepository:
    """User operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    async def create(self, email: str, first_name: str, last_name: str, role: UserRole, hashed_password: str) -> User:
        """Create a new user"""
        user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=role,
            hashed_password=hashed_password,
            created_at=datetime.utcnow(),
            is_active=True
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    async def get_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        stmt = select(User).where(User.email == email)
        result = self.db.execute(stmt)
        return result.scalars().first()

    async def get_by_id(self, user_id: str) -> Optional[User]:
        """Get user by ID"""
        stmt = select(User).where(User.id == user_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    async def list_all(self, skip: int = 0, limit: int = 100) -> List[User]:
        """List all users with pagination"""
        stmt = select(User).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    async def list_by_role(self, role: UserRole, skip: int = 0, limit: int = 100) -> List[User]:
        """List users by role"""
        stmt = select(User).where(User.role == role).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    async def update_password(self, user_id: str, hashed_password: str) -> Optional[User]:
        """Update user password"""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        user.hashed_password = hashed_password
        user.first_login_done = True
        self.db.commit()
        self.db.refresh(user)
        return user

    async def update_temp_password(self, user_id: str, temp_password: str) -> Optional[User]:
        """Update temporary password"""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        user.temp_password = temp_password
        user.temp_password_set_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(user)
        return user

    async def delete(self, user_id: str) -> bool:
        """Delete user"""
        user = await self.get_by_id(user_id)
        if not user:
            return False
        self.db.delete(user)
        self.db.commit()
        return True

    async def update_active_status(self, user_id: str, is_active: bool) -> Optional[User]:
        """Update user active status"""
        user = await self.get_by_id(user_id)
        if not user:
            return None
        user.is_active = is_active
        self.db.commit()
        self.db.refresh(user)
        return user

    async def add_apprenti_responsable(self, user_id: str, apprenti_id: str) -> Optional[User]:
        """Add apprenti to a tuteur/maitre/rh user's responsibilities"""
        user = await self.get_by_id(user_id)
        apprenti = await self.get_by_id(apprenti_id)
        if not user or not apprenti:
            return None
        user.apprenti_responsable.append(apprenti)
        self.db.commit()
        self.db.refresh(user)
        return user

    async def remove_apprenti_responsable(self, user_id: str, apprenti_id: str) -> Optional[User]:
        """Remove apprenti from a tuteur/maitre/rh user's responsibilities"""
        user = await self.get_by_id(user_id)
        apprenti = await self.get_by_id(apprenti_id)
        if not user or not apprenti:
            return None
        if apprenti in user.apprenti_responsable:
            user.apprenti_responsable.remove(apprenti)
            self.db.commit()
            self.db.refresh(user)
        return user

    async def count_all(self) -> int:
        """Count total users"""
        stmt = select(User)
        result = self.db.execute(stmt)
        return len(result.scalars().all())


class RevokedTokenRepository:
    """Revoked token operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    async def add(self, token: str, user_id: str, expires_at: datetime) -> RevokedToken:
        """Add a revoked token"""
        revoked = RevokedToken(
            token=token,
            user_id=user_id,
            revoked_at=datetime.utcnow(),
            expires_at=expires_at
        )
        self.db.add(revoked)
        self.db.commit()
        self.db.refresh(revoked)
        return revoked

    async def is_revoked(self, token: str) -> bool:
        """Check if token is revoked"""
        stmt = select(RevokedToken).where(RevokedToken.token == token)
        result = self.db.execute(stmt)
        return result.scalars().first() is not None

    async def get_by_token(self, token: str) -> Optional[RevokedToken]:
        """Get revoked token record"""
        stmt = select(RevokedToken).where(RevokedToken.token == token)
        result = self.db.execute(stmt)
        return result.scalars().first()

    async def cleanup_expired(self) -> int:
        """Delete expired revoked tokens"""
        stmt = select(RevokedToken).where(RevokedToken.expires_at < datetime.utcnow())
        result = self.db.execute(stmt)
        expired = result.scalars().all()
        for token in expired:
            self.db.delete(token)
        self.db.commit()
        return len(expired)
