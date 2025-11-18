"""
SQLAlchemy repositories for SQL database operations.
Replaces Motor-based MongoDB repositories.
"""
from typing import Optional, List, Any
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from datetime import datetime
from app.db.sql_models import User, RevokedToken, UserRole
from app.core.security import get_password_hash
import secrets
import string


class UserRepository:
    """User operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, email: str, first_name: str, last_name: str, role: UserRole, hashed_password: str, is_temp_password: bool = False) -> User:
        """Create a new user"""
        user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=role,
            hashed_password=hashed_password,
            is_temp_password=is_temp_password,
            created_at=datetime.utcnow(),
            is_active=True
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def get_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        stmt = select(User).where(User.email == email)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_by_id(self, user_id: str) -> Optional[User]:
        """Get user by ID"""
        stmt = select(User).where(User.id == user_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_all(self, skip: int = 0, limit: int = 100) -> List[User]:
        """List all users with pagination"""
        stmt = select(User).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_role(self, role: UserRole, skip: int = 0, limit: int = 100) -> List[User]:
        """List users by role"""
        stmt = select(User).where(User.role == role).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update_password(self, user_id: str, hashed_password: str) -> Optional[User]:
        """Update user password"""
        user = self.get_by_id(user_id)
        if not user:
            return None
        user.hashed_password = hashed_password
        user.is_temp_password = False
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_temp_password(self, user_id: str, temp_password: str) -> Optional[User]:
        """Update temporary password"""
        user = self.get_by_id(user_id)
        if not user:
            return None
        user.hashed_password = get_password_hash(temp_password)
        user.is_temp_password = True
        self.db.commit()
        self.db.refresh(user)
        return user

    def delete(self, user_id: str) -> bool:
        """Delete user"""
        user = self.get_by_id(user_id)
        if not user:
            return False
        self.db.delete(user)
        self.db.commit()
        return True

    def update_last_login(self, user_id: str) -> Optional[User]:
        """Met à jour le champ last_login de l'utilisateur avec l'heure actuelle."""
        user = self.get_by_id(user_id)
        if not user:
            return None
        user.last_login = datetime.utcnow()
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_active_status(self, user_id: str, is_active: bool) -> Optional[User]:
        """Update user active status"""
        user = self.get_by_id(user_id)
        if not user:
            return None
        user.is_active = is_active
        self.db.commit()
        self.db.refresh(user)
        return user

    def add_apprenti_responsable(self, user_id: str, apprenti_id: str, relation_type: str) -> Optional[User]:
        """Add apprenti to a tuteur/maitre/rh user's responsibilities with relation_type"""
        from app.db.sql_models import apprenti_responsable_table
        from sqlalchemy import insert

        user = self.get_by_id(user_id)
        apprenti = self.get_by_id(apprenti_id)
        if not user or not apprenti:
            return None

        # Check if relation already exists
        stmt = select(apprenti_responsable_table).where(
            and_(
                apprenti_responsable_table.c.responsable_id == int(user_id),
                apprenti_responsable_table.c.apprenti_id == int(apprenti_id)
            )
        )
        existing = self.db.execute(stmt).first()
        if existing:
            # Already exists, return user
            return user

        # Insert into N-to-N table with relation_type
        stmt = insert(apprenti_responsable_table).values(
            responsable_id=int(user_id),
            apprenti_id=int(apprenti_id),
            relation_type=relation_type,
            created_at=datetime.utcnow()
        )
        self.db.execute(stmt)
        self.db.commit()
        self.db.refresh(user)
        return user

    def remove_apprenti_responsable(self, user_id: str, apprenti_id: str) -> Optional[User]:
        """Remove apprenti from a tuteur/maitre/rh user's responsibilities"""
        user = self.get_by_id(user_id)
        apprenti = self.get_by_id(apprenti_id)
        if not user or not apprenti:
            return None
        # The ORM relationship on User is named 'apprentis_relations' (see sql_models)
        if apprenti in user.apprentis_relations:
            user.apprentis_relations.remove(apprenti)
            self.db.commit()
            self.db.refresh(user)
        return user

    def count_all(self) -> int:
        """Count total users"""
        stmt = select(User)
        result = self.db.execute(stmt)
        return len(result.scalars().all())

    def get_apprenti_responsables_with_type(self, apprenti_id: str) -> List[tuple]:
        """Get all responsables for an apprenti with their relation types"""
        from app.db.sql_models import apprenti_responsable_table

        stmt = select(
            User,
            apprenti_responsable_table.c.relation_type
        ).join(
            apprenti_responsable_table,
            User.id == apprenti_responsable_table.c.responsable_id
        ).where(
            apprenti_responsable_table.c.apprenti_id == int(apprenti_id)
        )

        result = self.db.execute(stmt)
        return [(row[0], row[1]) for row in result.all()]

    def get_responsable_apprentis(self, responsable_id: str) -> List[User]:
        """Get all apprentis for a responsable"""
        from app.db.sql_models import apprenti_responsable_table

        stmt = select(User).join(
            apprenti_responsable_table,
            User.id == apprenti_responsable_table.c.apprenti_id
        ).where(
            apprenti_responsable_table.c.responsable_id == int(responsable_id)
        )

        result = self.db.execute(stmt)
        return result.scalars().all()


class RevokedTokenRepository:
    """Revoked token operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    def add(self, token: str, user_id: str, expires_at: datetime) -> RevokedToken:
        """Add a revoked token"""
        revoked = RevokedToken(
            token_jti=token,
            user_id=user_id,
            expires_at=expires_at
        )
        self.db.add(revoked)
        self.db.commit()
        self.db.refresh(revoked)
        return revoked

    def is_revoked(self, token: str) -> bool:
        """Check if token is revoked"""
        stmt = select(RevokedToken).where(RevokedToken.token_jti == token)
        result = self.db.execute(stmt)
        return result.scalars().first() is not None

    def get_by_token(self, token: str) -> Optional[RevokedToken]:
        """Get revoked token record"""
        stmt = select(RevokedToken).where(RevokedToken.token_jti == token)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def cleanup_expired(self) -> int:
        """Delete expired revoked tokens"""
        stmt = select(RevokedToken).where(RevokedToken.expires_at < datetime.utcnow())
        result = self.db.execute(stmt)
        expired = result.scalars().all()
        for token in expired:
            self.db.delete(token)
        self.db.commit()
        return len(expired)
