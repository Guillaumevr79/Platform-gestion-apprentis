"""
Modèles SQLAlchemy pour PostgreSQL.
Remplace les modèles Pydantic/MongoDB.
"""
from datetime import datetime
from enum import Enum
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Table, Enum as SQLEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship

Base = declarative_base()


class UserRole(str, Enum):
    """Énumération des rôles utilisateurs."""
    COORDINATRICE = "coordinatrice"
    TUTEUR_PEDAGOGIQUE = "tuteur_pedagogique"
    MAITRE_APPRENTISSAGE = "maitre_apprentissage"
    INTERVENANT = "intervenant"
    RH_ENTREPRISE = "rh_entreprise"
    APPRENTI = "apprenti"


# Table d'association N-to-N pour les relations apprenti ↔ responsable
apprenti_responsable_table = Table(
    'apprenti_responsable',
    Base.metadata,
    Column('apprenti_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('responsable_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('relation_type', String(50), nullable=False),  # 'tuteur', 'maitre', 'rh'
    Column('created_at', DateTime, default=datetime.utcnow),
)


class User(Base):
    """Modèle utilisateur pour PostgreSQL."""
    __tablename__ = 'users'

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    first_name = Column(String(255), nullable=True)
    last_name = Column(String(255), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), nullable=False)
    is_temp_password = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    apprentis_relations = relationship(
        "User",
        secondary=apprenti_responsable_table,
        primaryjoin=id == apprenti_responsable_table.c.responsable_id,
        secondaryjoin=id == apprenti_responsable_table.c.apprenti_id,
        foreign_keys=[apprenti_responsable_table.c.apprenti_id, apprenti_responsable_table.c.responsable_id],
        backref="responsables",
        cascade="all, delete"
    )

    # Relation avec les tokens révoqués
    revoked_tokens = relationship("RevokedToken", back_populates="user", cascade="all, delete")

    def __repr__(self):
        return f"<User(id={self.id}, email={self.email}, role={self.role})>"


class RevokedToken(Base):
    """Modèle pour les tokens révoqués (déconnexion)."""
    __tablename__ = 'revoked_tokens'

    id = Column(Integer, primary_key=True, index=True)
    token_jti = Column(String(500), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relations
    user = relationship("User", back_populates="revoked_tokens")

    def __repr__(self):
        return f"<RevokedToken(token_jti={self.token_jti}, expires_at={self.expires_at})>"


# Modèles optionnels pour les futures fonctionnalités
class Promotion(Base):
    """Modèle pour les promotions/cohortes."""
    __tablename__ = 'promotions'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    year = Column(Integer, nullable=False)
    description = Column(String(1000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Entreprise(Base):
    """Modèle pour les entreprises."""
    __tablename__ = 'entreprises'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    address = Column(String(500), nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class JournalDeFormation(Base):
    """Modèle pour le journal de formation."""
    __tablename__ = 'journals_formation'

    id = Column(Integer, primary_key=True, index=True)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    date = Column(DateTime, default=datetime.utcnow)
    description = Column(String(2000), nullable=False)
    hours = Column(Integer, nullable=False)
    status = Column(String(50), default='draft')  # draft, submitted, validated
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Rapport(Base):
    """Modèle pour les rapports."""
    __tablename__ = 'rapports'

    id = Column(Integer, primary_key=True, index=True)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(500), nullable=False)
    content = Column(String(5000), nullable=False)
    submitted_date = Column(DateTime, nullable=True)
    status = Column(String(50), default='draft')  # draft, submitted, evaluated
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class NoteMensuelle(Base):
    """Modèle pour les notes mensuelles."""
    __tablename__ = 'notes_mensuelles'

    id = Column(Integer, primary_key=True, index=True)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    tutor_id = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    month = Column(Integer, nullable=False)  # 1-12
    year = Column(Integer, nullable=False)
    note = Column(Integer, nullable=True)  # 0-20
    comments = Column(String(2000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
