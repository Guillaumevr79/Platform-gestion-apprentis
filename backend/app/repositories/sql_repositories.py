"""
SQLAlchemy repositories for SQL database operations.
Replaces Motor-based MongoDB repositories.
"""
from typing import Optional, List, Any
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select, and_, or_, func
from datetime import datetime
from app.db.sql_models import User, RevokedToken, UserRole
from app.core.security import get_password_hash
import secrets
import string


class UserRepository:
    """User operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, email: str, first_name: str, last_name: str, role: UserRole, hashed_password: str, is_temp_password: bool = False, etablissement_id: int = None, promotion_id: int = None) -> User:
        """Create a new user"""
        user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=role,
            hashed_password=hashed_password,
            is_temp_password=is_temp_password,
            etablissement_id=etablissement_id,
            promotion_id=promotion_id,
            created_at=datetime.utcnow(),
            is_active=True
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def get_by_email(self, email: str) -> Optional[User]:
        """Get user by email with apprentis_relations loaded"""
        stmt = select(User).options(selectinload(User.apprentis_relations)).where(User.email == email)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_by_id(self, user_id: str) -> Optional[User]:
        """Get user by ID with apprentis_relations loaded"""
        stmt = select(User).options(selectinload(User.apprentis_relations)).where(User.id == user_id)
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

    def list_by_etablissement(self, etablissement_id: int, skip: int = 0, limit: int = 100) -> List[User]:
        """List users in a given etablissement."""
        stmt = select(User).where(User.etablissement_id == etablissement_id).offset(skip).limit(limit)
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

    def update_user(self, user_id: str, **kwargs) -> Optional[User]:
        """Update arbitrary user fields (admin use)."""
        user = self.get_by_id(user_id)
        if not user:
            return None
        for k, v in kwargs.items():
            if hasattr(user, k) and v is not None:
                setattr(user, k, v)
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
        user.last_login_at = datetime.utcnow()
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

    def get_apprentis_ids_for_ma(self, ma_id: int) -> List[int]:
        """Get list of apprentis IDs for a maître d'apprentissage"""
        from app.db.sql_models import apprenti_responsable_table
        stmt = select(apprenti_responsable_table.c.apprenti_id).where(
            apprenti_responsable_table.c.responsable_id == ma_id
        )
        result = self.db.execute(stmt)
        return [row[0] for row in result.fetchall()]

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
        """Get all responsables for an apprenti with their relation types and relation IDs"""
        from app.db.sql_models import apprenti_responsable_table

        stmt = select(
            User,
            apprenti_responsable_table.c.relation_type,
            apprenti_responsable_table.c.apprenti_id,
            apprenti_responsable_table.c.responsable_id
        ).join(
            apprenti_responsable_table,
            User.id == apprenti_responsable_table.c.responsable_id
        ).where(
            apprenti_responsable_table.c.apprenti_id == int(apprenti_id)
        )

        result = self.db.execute(stmt)
        # Retourne (user, relation_type, relation_id composite)
        return [(row[0], row[1], f"{row[2]}_{row[3]}") for row in result.all()]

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


# ============================================================================
# NOUVEAUX REPOSITORIES POUR USER STORIES MA1-MA5
# ============================================================================

from app.db.sql_models import JournalDeFormation, Deliverable, Comment, CompetenceGrid, SchoolCalendar


class JournalRepository:
    """Repository pour les journaux de formation (MA1)"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, apprenti_id: int, promotion_id: int, date: datetime, deadline: datetime,
               description: str, hours: int, status: str = "draft") -> JournalDeFormation:
        """Créer une entrée de journal"""
        journal = JournalDeFormation(
            apprenti_id=apprenti_id,
            promotion_id=promotion_id,
            date=date,
            deadline=deadline,
            description=description,
            hours=hours,
            status=status,
            created_at=datetime.utcnow()
        )
        self.db.add(journal)
        self.db.commit()
        self.db.refresh(journal)
        return journal

    def get_by_id(self, journal_id: int) -> Optional[JournalDeFormation]:
        """Récupérer un journal par ID"""
        stmt = select(JournalDeFormation).where(JournalDeFormation.id == journal_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_by_apprenti(self, apprenti_id: int, skip: int = 0, limit: int = 100) -> List[JournalDeFormation]:
        """Lister les journaux d'un apprenti"""
        stmt = select(JournalDeFormation).where(
            JournalDeFormation.apprenti_id == apprenti_id
        ).order_by(JournalDeFormation.date.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_apprentis(self, apprenti_ids: List[int], skip: int = 0, limit: int = 100) -> List[JournalDeFormation]:
        """Lister les journaux de plusieurs apprentis (pour un MA)"""
        stmt = select(JournalDeFormation).where(
            JournalDeFormation.apprenti_id.in_(apprenti_ids)
        ).order_by(JournalDeFormation.date.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_all(self, skip: int = 0, limit: int = 100) -> List[JournalDeFormation]:
        """Lister tous les journaux (pour coordinatrice)"""
        stmt = select(JournalDeFormation).order_by(
            JournalDeFormation.date.desc()
        ).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update_status(self, journal_id: int, status: str) -> Optional[JournalDeFormation]:
        """Mettre à jour le statut d'un journal"""
        journal = self.get_by_id(journal_id)
        if journal:
            journal.status = status
            journal.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(journal)
        return journal

    def delete(self, journal_id: int) -> bool:
        """Supprimer un journal"""
        journal = self.get_by_id(journal_id)
        if journal:
            self.db.delete(journal)
            self.db.commit()
            return True
        return False


class DeliverableRepository:
    """Repository pour les livrables (MA2)"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, apprenti_id: int, title: str, description: Optional[str] = None, 
               file_url: Optional[str] = None, file_name: Optional[str] = None, 
               file_type: Optional[str] = None, status: str = "draft", 
               template_id: Optional[int] = None) -> Deliverable:
        """Créer un livrable"""
        deliverable = Deliverable(
            apprenti_id=apprenti_id,
            title=title,
            description=description,
            file_url=file_url,
            file_name=file_name,
            file_type=file_type,
            status=status,
            template_id=template_id,
            submitted_date=datetime.utcnow(),
            created_at=datetime.utcnow()
        )
        self.db.add(deliverable)
        self.db.commit()
        self.db.refresh(deliverable)
        return deliverable

    def get_by_id(self, deliverable_id: int) -> Optional[Deliverable]:
        """Récupérer un livrable par ID"""
        stmt = select(Deliverable).where(Deliverable.id == deliverable_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_by_apprenti(self, apprenti_id: int, skip: int = 0, limit: int = 100) -> List[Deliverable]:
        """Lister les livrables d'un apprenti"""
        stmt = select(Deliverable).where(
            Deliverable.apprenti_id == apprenti_id
        ).order_by(Deliverable.submitted_date.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_apprentis(self, apprenti_ids: List[int], skip: int = 0, limit: int = 100) -> List[Deliverable]:
        """Lister les livrables de plusieurs apprentis (pour un MA)"""
        stmt = select(Deliverable).where(
            Deliverable.apprenti_id.in_(apprenti_ids)
        ).order_by(Deliverable.submitted_date.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_all(self, skip: int = 0, limit: int = 100) -> List[Deliverable]:
        """Lister tous les livrables (pour coordinatrice)"""
        stmt = select(Deliverable).order_by(
            Deliverable.submitted_date.desc()
        ).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()


class ConversationRepository:
    """Repository pour les conversations 1-to-1."""

    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, conversation_id: int):
        from app.db.sql_models import Conversation
        stmt = select(Conversation).where(Conversation.id == conversation_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_by_users(self, user1_id: int, user2_id: int):
        from app.db.sql_models import Conversation
        stmt = select(Conversation).where(
            and_(Conversation.user1_id == user1_id, Conversation.user2_id == user2_id)
        )
        result = self.db.execute(stmt)
        return result.scalars().first()

    def create(self, user1_id: int, user2_id: int, etablissement_id: int):
        from app.db.sql_models import Conversation
        convo = Conversation(
            user1_id=user1_id,
            user2_id=user2_id,
            etablissement_id=etablissement_id,
            created_at=datetime.utcnow(),
        )
        self.db.add(convo)
        self.db.commit()
        self.db.refresh(convo)
        return convo

    def list_by_user(self, user_id: int, skip: int = 0, limit: int = 100):
        from app.db.sql_models import Conversation
        stmt = select(Conversation).where(
            or_(Conversation.user1_id == user_id, Conversation.user2_id == user_id)
        ).order_by(Conversation.updated_at.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def touch(self, conversation_id: int):
        convo = self.get_by_id(conversation_id)
        if not convo:
            return None
        convo.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(convo)
        return convo

    def delete(self, conversation_id: int) -> bool:
        convo = self.get_by_id(conversation_id)
        if not convo:
            return False
        self.db.delete(convo)
        self.db.commit()
        return True


class MessageRepository:
    """Repository pour les messages."""

    def __init__(self, db: Session):
        self.db = db

    def create(
        self,
        conversation_id: int,
        sender_id: int,
        content: Optional[str],
        file_url: Optional[str],
        file_name: Optional[str],
        file_type: Optional[str],
    ):
        from app.db.sql_models import Message
        msg = Message(
            conversation_id=conversation_id,
            sender_id=sender_id,
            content=content,
            file_url=file_url,
            file_name=file_name,
            file_type=file_type,
            created_at=datetime.utcnow(),
        )
        self.db.add(msg)
        self.db.commit()
        self.db.refresh(msg)
        return msg


    def list_by_conversation(self, conversation_id: int, skip: int = 0, limit: int = 200):
        from app.db.sql_models import Message
        stmt = select(Message).where(
            Message.conversation_id == conversation_id
        ).order_by(Message.created_at.asc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_last_message(self, conversation_id: int):
        from app.db.sql_models import Message
        stmt = select(Message).where(
            Message.conversation_id == conversation_id
        ).order_by(Message.created_at.desc()).limit(1)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_by_id(self, message_id: int):
        from app.db.sql_models import Message
        stmt = select(Message).where(Message.id == message_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def count_unread_for_user(self, user_id: int):
        from app.db.sql_models import Message, Conversation
        stmt = select(func.count(Message.id)).join(
            Conversation, Conversation.id == Message.conversation_id
        ).where(
            and_(
                Message.read_at.is_(None),
                Message.sender_id != user_id,
                or_(Conversation.user1_id == user_id, Conversation.user2_id == user_id),
            )
        )
        result = self.db.execute(stmt)
        return result.scalar() or 0

    def count_unread_for_conversation(self, conversation_id: int, user_id: int):
        from app.db.sql_models import Message
        stmt = select(func.count(Message.id)).where(
            and_(
                Message.conversation_id == conversation_id,
                Message.read_at.is_(None),
                Message.sender_id != user_id,
            )
        )
        result = self.db.execute(stmt)
        return result.scalar() or 0

    def mark_read_for_conversation(self, conversation_id: int, user_id: int):
        from app.db.sql_models import Message
        stmt = select(Message).where(
            and_(
                Message.conversation_id == conversation_id,
                Message.read_at.is_(None),
                Message.sender_id != user_id,
            )
        )
        result = self.db.execute(stmt)
        messages = result.scalars().all()
        now = datetime.utcnow()
        for msg in messages:
            msg.read_at = now
        self.db.commit()
        return len(messages)


class PedagogicalDocumentRepository:
    """Repository pour les documents pedagogiques."""

    def __init__(self, db: Session):
        self.db = db

    def create(
        self,
        title: str,
        description: Optional[str],
        file_url: str,
        file_name: str,
        file_type: Optional[str],
        publish_comment: Optional[str],
        is_published: bool,
        created_by: Optional[int],
        published_at: Optional[datetime],
    ):
        from app.db.sql_models import PedagogicalDocument
        doc = PedagogicalDocument(
            title=title,
            description=description,
            file_url=file_url,
            file_name=file_name,
            file_type=file_type,
            publish_comment=publish_comment,
            is_published=is_published,
            published_at=published_at,
            created_by=created_by,
            created_at=datetime.utcnow(),
        )
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)
        return doc

    def get_by_id(self, doc_id: int):
        from app.db.sql_models import PedagogicalDocument
        stmt = select(PedagogicalDocument).where(PedagogicalDocument.id == doc_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_published(self, skip: int = 0, limit: int = 100):
        from app.db.sql_models import PedagogicalDocument
        stmt = select(PedagogicalDocument).where(
            PedagogicalDocument.is_published.is_(True)
        ).order_by(
            PedagogicalDocument.published_at.desc().nullslast(),
            PedagogicalDocument.created_at.desc()
        ).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_all(self, skip: int = 0, limit: int = 100):
        from app.db.sql_models import PedagogicalDocument
        stmt = select(PedagogicalDocument).order_by(
            PedagogicalDocument.created_at.desc()
        ).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, doc_id: int, **kwargs):
        doc = self.get_by_id(doc_id)
        if not doc:
            return None
        for k, v in kwargs.items():
            if hasattr(doc, k) and v is not None:
                setattr(doc, k, v)
        doc.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(doc)
        return doc

    def delete(self, doc_id: int) -> bool:
        doc = self.get_by_id(doc_id)
        if not doc:
            return False
        self.db.delete(doc)
        self.db.commit()
        return True


# ===========================
# Repositories pour les zones de dépôt (CA7)
# ===========================
class DepositZoneTemplateRepository:
    """Repository pour les templates de zones de dépôt"""

    def __init__(self, db):
        self.db = db

    def create(self, name: str, promotion_id: int, deposit_type: str, description: str = None, start_date=None, end_date=None, created_by: int = None):
        from app.db.sql_models import DepositZoneTemplate
        template = DepositZoneTemplate(
            name=name,
            description=description,
            deposit_type=deposit_type,
            promotion_id=promotion_id,
            start_date=start_date,
            end_date=end_date,
            created_by=created_by,
            created_at=datetime.utcnow()
        )
        self.db.add(template)
        self.db.commit()
        self.db.refresh(template)
        return template

    def list_all(self, skip: int = 0, limit: int = 100):
        from app.db.sql_models import DepositZoneTemplate
        stmt = select(DepositZoneTemplate).order_by(DepositZoneTemplate.created_at.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_by_id(self, template_id: int):
        from app.db.sql_models import DepositZoneTemplate
        stmt = select(DepositZoneTemplate).where(DepositZoneTemplate.id == template_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def update(self, template_id: int, **kwargs):
        template = self.get_by_id(template_id)
        if not template:
            return None
        for k, v in kwargs.items():
            if hasattr(template, k) and v is not None:
                setattr(template, k, v)
        template.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(template)
        return template

    def delete(self, template_id: int) -> bool:
        template = self.get_by_id(template_id)
        if not template:
            return False
        self.db.delete(template)
        self.db.commit()
        return True


class DepositZoneRepository:
    """Repository pour les zones individuelles"""

    def __init__(self, db):
        self.db = db

    def create(self, template_id: int, apprenti_id: int, is_open: bool = True, closure_message: str = None):
        from app.db.sql_models import DepositZone
        zone = DepositZone(
            template_id=template_id,
            apprenti_id=apprenti_id,
            is_open=is_open,
            closure_message=closure_message,
            created_at=datetime.utcnow()
        )
        self.db.add(zone)
        self.db.commit()
        self.db.refresh(zone)
        return zone

    def list_by_template(self, template_id: int):
        from app.db.sql_models import DepositZone
        stmt = select(DepositZone).where(DepositZone.template_id == template_id).order_by(DepositZone.apprenti_id)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_by_id(self, zone_id: int):
        from app.db.sql_models import DepositZone
        stmt = select(DepositZone).where(DepositZone.id == zone_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def update(self, zone_id: int, **kwargs):
        zone = self.get_by_id(zone_id)
        if not zone:
            return None
        for k, v in kwargs.items():
            if hasattr(zone, k) and v is not None:
                setattr(zone, k, v)
        zone.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(zone)
        return zone

    def toggle_status(self, zone_id: int, is_open: bool, closure_message: str, modified_by: int):
        zone = self.get_by_id(zone_id)
        if not zone:
            return None
        zone.is_open = is_open
        zone.closure_message = closure_message
        zone.last_modified_by = modified_by
        zone.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(zone)
        return zone

    def toggle_all_by_template(self, template_id: int, is_open: bool, closure_message: str, modified_by: int) -> int:
        from app.db.sql_models import DepositZone
        stmt = select(DepositZone).where(DepositZone.template_id == template_id)
        result = self.db.execute(stmt)
        zones = result.scalars().all()
        count = 0
        for z in zones:
            z.is_open = is_open
            z.closure_message = closure_message
            z.last_modified_by = modified_by
            z.updated_at = datetime.utcnow()
            count += 1
        self.db.commit()
        return count

    def list_by_apprenti(self, apprenti_id: int):
        """Lister toutes les zones de dépôt d'un apprenti avec les infos du template."""
        from app.db.sql_models import DepositZone
        from sqlalchemy.orm import joinedload
        stmt = select(DepositZone).options(joinedload(DepositZone.template)).where(DepositZone.apprenti_id == apprenti_id).order_by(DepositZone.created_at.desc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_zone_for_user(self, apprenti_id: int, deposit_type: str):
        """Retourne la zone d'un apprenti pour le type de dépôt demandé (jointure template)."""
        from app.db.sql_models import DepositZone, DepositZoneTemplate
        stmt = select(DepositZone).join(DepositZoneTemplate, DepositZone.template_id == DepositZoneTemplate.id).where(
            DepositZone.apprenti_id == apprenti_id,
            DepositZoneTemplate.deposit_type.in_([deposit_type, 'both'])
        )
        result = self.db.execute(stmt)
        return result.scalars().first()

    def update_status(self, deliverable_id: int, status: str, reviewed_date: Optional[datetime] = None) -> Optional[Deliverable]:
        """Mettre à jour le statut d'un livrable"""
        deliverable = self.get_by_id(deliverable_id)
        if deliverable:
            deliverable.status = status
            if reviewed_date:
                deliverable.reviewed_date = reviewed_date
            deliverable.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(deliverable)
        return deliverable

    def delete(self, deliverable_id: int) -> bool:
        """Supprimer un livrable"""
        deliverable = self.get_by_id(deliverable_id)
        if deliverable:
            self.db.delete(deliverable)
            self.db.commit()
            return True
        return False


class CommentRepository:
    """Repository pour les commentaires (MA3)"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, author_id: int, content: str, journal_id: Optional[int] = None, 
               deliverable_id: Optional[int] = None) -> Comment:
        """Créer un commentaire"""
        comment = Comment(
            author_id=author_id,
            content=content,
            journal_id=journal_id,
            deliverable_id=deliverable_id,
            created_at=datetime.utcnow()
        )
        self.db.add(comment)
        self.db.commit()
        self.db.refresh(comment)
        return comment

    def get_by_id(self, comment_id: int) -> Optional[Comment]:
        """Récupérer un commentaire par ID"""
        stmt = select(Comment).where(Comment.id == comment_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_by_journal(self, journal_id: int) -> List[Comment]:
        """Lister les commentaires d'un journal"""
        stmt = select(Comment).where(
            Comment.journal_id == journal_id
        ).order_by(Comment.created_at.asc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_deliverable(self, deliverable_id: int) -> List[Comment]:
        """Lister les commentaires d'un livrable"""
        stmt = select(Comment).where(
            Comment.deliverable_id == deliverable_id
        ).order_by(Comment.created_at.asc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, comment_id: int, content: str) -> Optional[Comment]:
        """Mettre à jour un commentaire"""
        comment = self.get_by_id(comment_id)
        if comment:
            comment.content = content
            comment.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(comment)
        return comment

    def delete(self, comment_id: int) -> bool:
        """Supprimer un commentaire"""
        comment = self.get_by_id(comment_id)
        if comment:
            self.db.delete(comment)
            self.db.commit()
            return True
        return False


class CompetenceRepository:
    """Repository pour la grille de compétences (MA4)"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, apprenti_id: int, evaluator_id: int, competence_name: str, 
               level: int, max_level: int = 5, competence_category: Optional[str] = None,
               comments: Optional[str] = None) -> CompetenceGrid:
        """Créer une évaluation de compétence"""
        competence = CompetenceGrid(
            apprenti_id=apprenti_id,
            evaluator_id=evaluator_id,
            competence_name=competence_name,
            level=level,
            max_level=max_level,
            competence_category=competence_category,
            comments=comments,
            evaluation_date=datetime.utcnow(),
            created_at=datetime.utcnow()
        )
        self.db.add(competence)
        self.db.commit()
        self.db.refresh(competence)
        return competence

    def get_by_id(self, competence_id: int) -> Optional[CompetenceGrid]:
        """Récupérer une évaluation par ID"""
        stmt = select(CompetenceGrid).where(CompetenceGrid.id == competence_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_by_apprenti(self, apprenti_id: int) -> List[CompetenceGrid]:
        """Lister les compétences d'un apprenti"""
        stmt = select(CompetenceGrid).where(
            CompetenceGrid.apprenti_id == apprenti_id
        ).order_by(CompetenceGrid.evaluation_date.desc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_evaluator(self, evaluator_id: int) -> List[CompetenceGrid]:
        """Lister les évaluations faites par un évaluateur"""
        stmt = select(CompetenceGrid).where(
            CompetenceGrid.evaluator_id == evaluator_id
        ).order_by(CompetenceGrid.evaluation_date.desc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, competence_id: int, level: int, comments: Optional[str] = None) -> Optional[CompetenceGrid]:
        """Mettre à jour une évaluation de compétence"""
        competence = self.get_by_id(competence_id)
        if competence:
            competence.level = level
            if comments is not None:
                competence.comments = comments
            competence.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(competence)
        return competence

    def delete(self, competence_id: int) -> bool:
        """Supprimer une évaluation"""
        competence = self.get_by_id(competence_id)
        if competence:
            self.db.delete(competence)
            self.db.commit()
            return True
        return False


class SchoolCalendarRepository:
    """Repository pour le calendrier école (MA5)"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, title: str, start_date: datetime, end_date: datetime, event_type: str,
               description: Optional[str] = None, apprenti_id: Optional[int] = None,
               promotion_id: Optional[int] = None, is_all_day: bool = False,
               location: Optional[str] = None, meeting_link: Optional[str] = None) -> SchoolCalendar:
        """Créer un événement de calendrier"""
        event = SchoolCalendar(
            title=title,
            description=description,
            event_type=event_type,
            start_date=start_date,
            end_date=end_date,
            apprenti_id=apprenti_id,
            promotion_id=promotion_id,
            is_all_day=is_all_day,
            location=location,
            meeting_link=meeting_link,
            created_at=datetime.utcnow()
        )
        self.db.add(event)
        self.db.commit()
        self.db.refresh(event)
        return event

    def get_by_id(self, event_id: int) -> Optional[SchoolCalendar]:
        """Récupérer un événement par ID"""
        stmt = select(SchoolCalendar).where(SchoolCalendar.id == event_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_by_date_range(self, start_date: datetime, end_date: datetime, 
                          apprenti_id: Optional[int] = None) -> List[SchoolCalendar]:
        """Lister les événements dans une plage de dates"""
        conditions = [
            SchoolCalendar.start_date >= start_date,
            SchoolCalendar.end_date <= end_date
        ]
        
        if apprenti_id:
            # Événements spécifiques à l'apprenti OU événements globaux (apprenti_id = None)
            conditions.append(
                (SchoolCalendar.apprenti_id == apprenti_id) | (SchoolCalendar.apprenti_id.is_(None))
            )
        
        stmt = select(SchoolCalendar).where(and_(*conditions)).order_by(SchoolCalendar.start_date.asc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_apprenti(self, apprenti_id: int) -> List[SchoolCalendar]:
        """Lister tous les événements d'un apprenti"""
        stmt = select(SchoolCalendar).where(
            (SchoolCalendar.apprenti_id == apprenti_id) | (SchoolCalendar.apprenti_id.is_(None))
        ).order_by(SchoolCalendar.start_date.asc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_all(self, skip: int = 0, limit: int = 100) -> List[SchoolCalendar]:
        """Lister tous les événements"""
        stmt = select(SchoolCalendar).order_by(
            SchoolCalendar.start_date.asc()
        ).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, event_id: int, **kwargs) -> Optional[SchoolCalendar]:
        """Mettre à jour un événement"""
        event = self.get_by_id(event_id)
        if event:
            for key, value in kwargs.items():
                if hasattr(event, key):
                    setattr(event, key, value)
            event.updated_at = datetime.utcnow()
            self.db.commit()
            self.db.refresh(event)
        return event

    def delete(self, event_id: int) -> bool:
        """Supprimer un événement"""
        event = self.get_by_id(event_id)
        if event:
            self.db.delete(event)
            self.db.commit()
            return True
        return False


class CompetenceTemplateRepository:
    """Repository pour les templates de compétences"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, name: str, category: str, created_by: int, description: str = None,
               display_order: int = 0, semester: str = None, is_active: bool = True):
        """Créer un template de compétence"""
        from app.db.sql_models import CompetenceTemplate
        template = CompetenceTemplate(
            name=name,
            category=category,
            description=description,
            display_order=display_order,
            semester=semester,
            is_active=is_active,
            created_by=created_by,
            created_at=datetime.utcnow()
        )
        self.db.add(template)
        self.db.commit()
        self.db.refresh(template)
        return template

    def get_by_id(self, template_id: int):
        """Récupérer un template par ID"""
        from app.db.sql_models import CompetenceTemplate
        stmt = select(CompetenceTemplate).where(CompetenceTemplate.id == template_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_all(self, active_only: bool = True, skip: int = 0, limit: int = 100):
        """Lister tous les templates"""
        from app.db.sql_models import CompetenceTemplate
        stmt = select(CompetenceTemplate)
        if active_only:
            stmt = stmt.where(CompetenceTemplate.is_active == True)
        stmt = stmt.order_by(CompetenceTemplate.display_order, CompetenceTemplate.name).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_category(self, category: str, active_only: bool = True):
        """Lister les templates par catégorie"""
        from app.db.sql_models import CompetenceTemplate
        stmt = select(CompetenceTemplate).where(CompetenceTemplate.category == category)
        if active_only:
            stmt = stmt.where(CompetenceTemplate.is_active == True)
        stmt = stmt.order_by(CompetenceTemplate.display_order, CompetenceTemplate.name)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_semester(self, semester: str, active_only: bool = True):
        """Lister les templates par semestre"""
        from app.db.sql_models import CompetenceTemplate
        stmt = select(CompetenceTemplate).where(CompetenceTemplate.semester == semester)
        if active_only:
            stmt = stmt.where(CompetenceTemplate.is_active == True)
        stmt = stmt.order_by(CompetenceTemplate.display_order, CompetenceTemplate.name)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, template_id: int, **kwargs):
        """Mettre à jour un template"""
        template = self.get_by_id(template_id)
        if not template:
            return None
        
        for key, value in kwargs.items():
            if hasattr(template, key) and value is not None:
                setattr(template, key, value)
        
        template.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(template)
        return template

    def delete(self, template_id: int) -> bool:
        """Désactiver un template (soft delete)"""
        template = self.get_by_id(template_id)
        if template:
            template.is_active = False
            template.updated_at = datetime.utcnow()
            self.db.commit()
            return True
        return False


class CompetenceEvaluationRepository:
    """Repository pour les évaluations de compétences"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, competence_template_id: int, apprenti_id: int, evaluator_id: int,
               rating: int, semester: str, comments: str = None):
        """Créer une évaluation"""
        from app.db.sql_models import CompetenceEvaluation
        evaluation = CompetenceEvaluation(
            competence_template_id=competence_template_id,
            apprenti_id=apprenti_id,
            evaluator_id=evaluator_id,
            rating=rating,
            semester=semester,
            comments=comments,
            evaluation_date=datetime.utcnow(),
            created_at=datetime.utcnow()
        )
        self.db.add(evaluation)
        self.db.commit()
        self.db.refresh(evaluation)
        return evaluation

    def get_by_id(self, evaluation_id: int):
        """Récupérer une évaluation par ID"""
        from app.db.sql_models import CompetenceEvaluation
        stmt = select(CompetenceEvaluation).where(CompetenceEvaluation.id == evaluation_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_existing(self, competence_template_id: int, apprenti_id: int, semester: str, evaluator_id: int):
        """Vérifier si une évaluation existe déjà"""
        from app.db.sql_models import CompetenceEvaluation
        stmt = select(CompetenceEvaluation).where(
            and_(
                CompetenceEvaluation.competence_template_id == competence_template_id,
                CompetenceEvaluation.apprenti_id == apprenti_id,
                CompetenceEvaluation.semester == semester,
                CompetenceEvaluation.evaluator_id == evaluator_id
            )
        )
        result = self.db.execute(stmt)
        return result.scalars().first()

    def list_by_apprenti(self, apprenti_id: int, semester: str = None):
        """Lister les évaluations d'un apprenti avec les informations de l'évaluateur"""
        from app.db.sql_models import CompetenceEvaluation, User
        from sqlalchemy.orm import joinedload
        
        stmt = (
            select(CompetenceEvaluation)
            .options(joinedload(CompetenceEvaluation.evaluator))
            .where(CompetenceEvaluation.apprenti_id == apprenti_id)
        )
        if semester:
            stmt = stmt.where(CompetenceEvaluation.semester == semester)
        stmt = stmt.order_by(CompetenceEvaluation.evaluation_date.desc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_evaluator(self, evaluator_id: int):
        """Lister les évaluations d'un évaluateur"""
        from app.db.sql_models import CompetenceEvaluation
        stmt = select(CompetenceEvaluation).where(CompetenceEvaluation.evaluator_id == evaluator_id)
        stmt = stmt.order_by(CompetenceEvaluation.evaluation_date.desc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def list_by_template(self, template_id: int, apprenti_id: int = None):
        """Lister les évaluations pour un template"""
        from app.db.sql_models import CompetenceEvaluation
        stmt = select(CompetenceEvaluation).where(CompetenceEvaluation.competence_template_id == template_id)
        if apprenti_id:
            stmt = stmt.where(CompetenceEvaluation.apprenti_id == apprenti_id)
        stmt = stmt.order_by(CompetenceEvaluation.evaluation_date.desc())
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, evaluation_id: int, **kwargs):
        """Mettre à jour une évaluation"""
        evaluation = self.get_by_id(evaluation_id)
        if not evaluation:
            return None
        
        for key, value in kwargs.items():
            if hasattr(evaluation, key) and value is not None:
                setattr(evaluation, key, value)
        
        evaluation.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(evaluation)
        return evaluation

    def delete(self, evaluation_id: int) -> bool:
        """Supprimer une évaluation"""
        evaluation = self.get_by_id(evaluation_id)
        if evaluation:
            self.db.delete(evaluation)
            self.db.commit()
            return True
        return False


class EvaluationRepository:
    """Evaluation (rendus) operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, ma_id: int, apprenti_id: int, deliverable_id: Optional[int] = None,
               journal_id: Optional[int] = None, score: int = 0, comment: Optional[str] = None) -> "Evaluation":
        """Créer une évaluation"""
        from app.db.sql_models import Evaluation
        evaluation = Evaluation(
            ma_id=ma_id,
            apprenti_id=apprenti_id,
            deliverable_id=deliverable_id,
            journal_id=journal_id,
            score=score,
            comment=comment,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        self.db.add(evaluation)
        self.db.commit()
        self.db.refresh(evaluation)
        return evaluation

    def get_by_id(self, evaluation_id: int) -> Optional["Evaluation"]:
        """Récupérer une évaluation par ID"""
        from app.db.sql_models import Evaluation
        stmt = select(Evaluation).where(Evaluation.id == evaluation_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_by_apprenti(self, apprenti_id: int, skip: int = 0, limit: int = 50) -> List["Evaluation"]:
        """Récupérer les évaluations d'un apprenti"""
        from app.db.sql_models import Evaluation
        stmt = select(Evaluation).where(
            Evaluation.apprenti_id == apprenti_id
        ).order_by(Evaluation.created_at.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_by_ma(self, ma_id: int, skip: int = 0, limit: int = 50) -> List["Evaluation"]:
        """Récupérer les évaluations données par un MA"""
        from app.db.sql_models import Evaluation
        stmt = select(Evaluation).where(
            Evaluation.ma_id == ma_id
        ).order_by(Evaluation.created_at.desc()).offset(skip).limit(limit)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_by_deliverable(self, deliverable_id: int) -> List["Evaluation"]:
        """Récupérer les évaluations d'un livrable"""
        from app.db.sql_models import Evaluation
        stmt = select(Evaluation).where(Evaluation.deliverable_id == deliverable_id)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def get_by_journal(self, journal_id: int) -> List["Evaluation"]:
        """Récupérer les évaluations d'un journal"""
        from app.db.sql_models import Evaluation
        stmt = select(Evaluation).where(Evaluation.journal_id == journal_id)
        result = self.db.execute(stmt)
        return result.scalars().all()

    def update(self, evaluation_id: int, data) -> Optional["Evaluation"]:
        """Mettre à jour une évaluation"""
        from app.db.sql_models import Evaluation
        evaluation = self.get_by_id(evaluation_id)
        if not evaluation:
            return None
        if hasattr(data, 'score'):
            evaluation.score = data.score
        if hasattr(data, 'comment'):
            evaluation.comment = data.comment
        evaluation.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(evaluation)
        return evaluation

    def delete(self, evaluation_id: int) -> bool:
        """Supprimer une évaluation"""
        evaluation = self.get_by_id(evaluation_id)
        if evaluation:
            self.db.delete(evaluation)
            self.db.commit()
            return True
        return False

class NotificationRepository:
    """Notification operations with SQLAlchemy ORM"""

    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: int, type: str, title: str, message: Optional[str] = None, 
               related_type: Optional[str] = None, related_id: Optional[int] = None) -> "Notification":
        """Créer une notification"""
        from app.db.sql_models import Notification
        notification = Notification(
            user_id=user_id,
            type=type,
            title=title,
            message=message,
            related_type=related_type,
            related_id=related_id,
            is_read=False,
            created_at=datetime.utcnow()
        )
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def get_by_id(self, notification_id: int) -> Optional["Notification"]:
        """Récupérer une notification par ID"""
        from app.db.sql_models import Notification
        stmt = select(Notification).where(Notification.id == notification_id)
        result = self.db.execute(stmt)
        return result.scalars().first()

    def get_user_notifications(self, user_id: int, skip: int = 0, limit: int = 50, unread_only: bool = False) -> List["Notification"]:
        """Récupérer les notifications d'un utilisateur"""
        from app.db.sql_models import Notification
        query = select(Notification).where(Notification.user_id == user_id)
        if unread_only:
            query = query.where(Notification.is_read == False)
        query = query.order_by(Notification.created_at.desc()).offset(skip).limit(limit)
        result = self.db.execute(query)
        return result.scalars().all()

    def get_unread_count(self, user_id: int) -> int:
        """Compter les notifications non lues"""
        from app.db.sql_models import Notification
        stmt = select(func.count(Notification.id)).where(
            and_(Notification.user_id == user_id, Notification.is_read == False)
        )
        result = self.db.execute(stmt)
        return result.scalar() or 0

    def mark_as_read(self, notification_id: int) -> bool:
        """Marquer une notification comme lue"""
        from app.db.sql_models import Notification
        notification = self.get_by_id(notification_id)
        if notification:
            notification.is_read = True
            self.db.commit()
            return True
        return False

    def mark_all_as_read(self, user_id: int) -> int:
        """Marquer toutes les notifications comme lues"""
        from app.db.sql_models import Notification
        stmt = select(Notification).where(
            and_(Notification.user_id == user_id, Notification.is_read == False)
        )
        notifications = self.db.execute(stmt).scalars().all()
        for notification in notifications:
            notification.is_read = True
        self.db.commit()
        return len(notifications)

    def delete(self, notification_id: int) -> bool:
        """Supprimer une notification"""
        notification = self.get_by_id(notification_id)
        if notification:
            self.db.delete(notification)
            self.db.commit()
            return True
        return False

    def delete_by_user(self, user_id: int) -> int:
        """Supprimer toutes les notifications d'un utilisateur"""
        from app.db.sql_models import Notification
        stmt = select(Notification).where(Notification.user_id == user_id)
        notifications = self.db.execute(stmt).scalars().all()
        for notification in notifications:
            self.db.delete(notification)
        self.db.commit()
        return len(notifications)