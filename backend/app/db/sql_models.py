"""
Modèles SQLAlchemy pour PostgreSQL.
Remplace les modèles Pydantic/MongoDB.
"""
from datetime import datetime
from enum import Enum
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Table, Enum as SQLEnum, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship

Base = declarative_base()


class UserRole(str, Enum):
    """Énumération des rôles utilisateurs."""
    SUPER_ADMIN = "super_admin"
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
    full_name = Column(String(500), nullable=True)
    phone = Column(String(20), nullable=True)
    civility = Column(String(10), nullable=True)  # M, Mme, Mlle
    birthDate = Column(String(50), nullable=True)  # YYYY-MM-DD format
    nationality = Column(String(100), nullable=True)
    address = Column(String(500), nullable=True)
    city = Column(String(100), nullable=True)
    postalCode = Column(String(10), nullable=True)
    socialSecurityNumber = Column(String(50), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), nullable=False)
    is_temp_password = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    last_login_at = Column(DateTime, nullable=True)
    etablissement_id = Column(Integer, ForeignKey('etablissements.id', ondelete='SET NULL'), nullable=True)
    # Optional relation to Promotion (an apprenti may belong to a promotion)
    promotion_id = Column(Integer, ForeignKey('promotions.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    etablissement = relationship("Etablissement", back_populates="users")
    promotion = relationship("Promotion")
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
class Etablissement(Base):
    """Modèle pour les établissements."""
    __tablename__ = 'etablissements'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    address = Column(String(500), nullable=True)
    city = Column(String(100), nullable=True)
    postal_code = Column(String(10), nullable=True)
    phone = Column(String(20), nullable=True)
    email = Column(String(255), nullable=True)
    logo_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    promotions = relationship("Promotion", back_populates="etablissement", cascade="all, delete")
    users = relationship("User", back_populates="etablissement")


class Promotion(Base):
    """Modèle pour les promotions/cohortes."""
    __tablename__ = 'promotions'

    id = Column(Integer, primary_key=True, index=True)
    etablissement_id = Column(Integer, ForeignKey('etablissements.id', ondelete='CASCADE'), nullable=False)
    name = Column(String(255), nullable=False)
    year = Column(Integer, nullable=False)
    description = Column(String(1000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    etablissement = relationship("Etablissement", back_populates="promotions")
    journal_templates = relationship("JournalTemplate", back_populates="promotion", cascade="all, delete")
    deliverable_templates = relationship("DeliverableTemplate", back_populates="promotion", cascade="all, delete")
    calendar_events = relationship("SchoolCalendar", back_populates="promotion")


# ===========================
# Zones de dépôt (CA7)
# ===========================
class DepositZoneTemplate(Base):
    """Modèle pour les templates de zones de dépôt créés par la coordinatrice pour une promotion."""
    __tablename__ = 'deposit_zone_templates'

    id = Column(Integer, primary_key=True, index=True)
    promotion_id = Column(Integer, ForeignKey('promotions.id', ondelete='CASCADE'), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(String(1000), nullable=True)
    deposit_type = Column(String(50), nullable=False)  # 'journal', 'deliverable', 'both'
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    promotion = relationship("Promotion")
    creator = relationship("User", foreign_keys=[created_by])
    zones = relationship("DepositZone", back_populates="template", cascade="all, delete")


class DepositZone(Base):
    """Modèle pour les zones individuelles basées sur un template (par apprenti)."""
    __tablename__ = 'deposit_zones'

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey('deposit_zone_templates.id', ondelete='CASCADE'), nullable=False)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    is_open = Column(Boolean, default=True)
    closure_message = Column(String(500), nullable=True)
    last_modified_by = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    template = relationship("DepositZoneTemplate", back_populates="zones")
    apprenti = relationship("User", foreign_keys=[apprenti_id])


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


class JournalTemplate(Base):
    """Modèle pour les templates de journaux créés par la coordinatrice pour une promotion."""
    __tablename__ = 'journal_templates'

    id = Column(Integer, primary_key=True, index=True)
    promotion_id = Column(Integer, ForeignKey('promotions.id', ondelete='CASCADE'), nullable=False)
    etablissement_id = Column(Integer, ForeignKey('etablissements.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(String(2000), nullable=False)  # Instructions générales pour les apprentis
    school_level = Column(String(10), nullable=False)  # Ea1, Ea2, Ea3, Ea4, Ea5
    deadline = Column(DateTime, nullable=False)  # Date limite pour soumettre le journal
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    etablissement = relationship("Etablissement")
    promotion = relationship("Promotion", back_populates="journal_templates")
    journals = relationship("JournalDeFormation", back_populates="template", cascade="all, delete")


class JournalDeFormation(Base):
    """Modèle pour le journal de formation individuel d'un apprenti basé sur un template."""
    __tablename__ = 'journals_formation'

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey('journal_templates.id', ondelete='CASCADE'), nullable=False)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    date = Column(DateTime, default=datetime.utcnow)
    status = Column(String(50), default='draft')  # draft, submitted, validated
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    template = relationship("JournalTemplate", back_populates="journals")
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    periodes = relationship("JournalPeriode", back_populates="journal", cascade="all, delete")
    comments = relationship("Comment", back_populates="journal", cascade="all, delete")


class JournalPeriode(Base):
    """Modèle pour les périodes de travail dans un journal de formation."""
    __tablename__ = 'journal_periodes'

    id = Column(Integer, primary_key=True, index=True)
    journal_id = Column(Integer, ForeignKey('journals_formation.id', ondelete='CASCADE'), nullable=False)
    date_debut = Column(DateTime, nullable=False)
    date_fin = Column(DateTime, nullable=False)
    description_missions = Column(String(2000), nullable=False)  # Ce que l'apprenti a fait
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    journal = relationship("JournalDeFormation", back_populates="periodes")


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

    # Relations
    apprenti = relationship("User", foreign_keys=[apprenti_id])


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

    # Relations
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    tutor = relationship("User", foreign_keys=[tutor_id])


# ============================================================================
# NOUVEAUX MODÈLES POUR USER STORIES MA1-MA5
# ============================================================================

class DeliverableTemplate(Base):
    """Modèle pour les templates de livrables créés par la coordinatrice pour une promotion."""
    __tablename__ = 'deliverable_templates'

    id = Column(Integer, primary_key=True, index=True)
    promotion_id = Column(Integer, ForeignKey('promotions.id', ondelete='CASCADE'), nullable=False)
    etablissement_id = Column(Integer, ForeignKey('etablissements.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(String(2000), nullable=False)  # Instructions générales pour les apprentis
    school_level = Column(String(10), nullable=False)  # Ea1, Ea2, Ea3, Ea4, Ea5
    deadline = Column(DateTime, nullable=False)  # Date limite pour soumettre le livrable
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    etablissement = relationship("Etablissement")
    promotion = relationship("Promotion", back_populates="deliverable_templates")
    deliverables = relationship("Deliverable", back_populates="template", cascade="all, delete")


class Deliverable(Base):
    """Modèle pour les livrables (MA2: Consulter leurs livrables)."""
    __tablename__ = 'deliverables'

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey('deliverable_templates.id', ondelete='CASCADE'), nullable=True)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(500), nullable=False)
    description = Column(String(2000), nullable=True)
    file_url = Column(String(1000), nullable=True)  # Lien vers fichier (S3, local, etc.)
    file_name = Column(String(255), nullable=True)
    file_type = Column(String(50), nullable=True)  # pdf, docx, etc.
    status = Column(String(50), default='draft')  # draft, submitted, reviewed, approved, rejected
    submitted_date = Column(DateTime, default=datetime.utcnow)
    reviewed_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    template = relationship("DeliverableTemplate", back_populates="deliverables")
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    comments = relationship("Comment", back_populates="deliverable", cascade="all, delete")


class PedagogicalDocument(Base):
    """Documents pedagogiques publies par la coordinatrice."""
    __tablename__ = 'pedagogical_documents'

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(String(2000), nullable=True)
    file_url = Column(String(1000), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=True)
    publish_comment = Column(String(2000), nullable=True)
    is_published = Column(Boolean, default=True)
    published_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    creator = relationship("User", foreign_keys=[created_by])


class Conversation(Base):
    """Conversation 1-to-1 entre deux utilisateurs d'un meme etablissement."""
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    user1_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    user2_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    etablissement_id = Column(Integer, ForeignKey("etablissements.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user1 = relationship("User", foreign_keys=[user1_id])
    user2 = relationship("User", foreign_keys=[user2_id])
    messages = relationship("Message", back_populates="conversation", cascade="all, delete")


class Message(Base):
    """Message dans une conversation 1-to-1."""
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=True)
    file_url = Column(String(1000), nullable=True)
    file_name = Column(String(255), nullable=True)
    file_type = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    read_at = Column(DateTime, nullable=True)

    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id])


class Comment(Base):
    """Modèle pour les commentaires (MA3: Commenter les documents)."""
    __tablename__ = 'comments'

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    content = Column(String(2000), nullable=False)
    
    # Commentaire peut être sur un journal OU un livrable
    journal_id = Column(Integer, ForeignKey('journals_formation.id', ondelete='CASCADE'), nullable=True)
    deliverable_id = Column(Integer, ForeignKey('deliverables.id', ondelete='CASCADE'), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    author = relationship("User", foreign_keys=[author_id])
    journal = relationship("JournalDeFormation", back_populates="comments")
    deliverable = relationship("Deliverable", back_populates="comments")


class CompetenceGrid(Base):
    """Modèle ANCIEN pour la grille de compétences - DEPRECATED, conservé pour migration."""
    __tablename__ = 'competence_grids'

    id = Column(Integer, primary_key=True, index=True)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    evaluator_id = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    competence_name = Column(String(500), nullable=False)  # Ex: "Développement Backend"
    competence_category = Column(String(255), nullable=True)  # Ex: "Technique", "Comportemental"
    level = Column(Integer, nullable=False)  # 1-5 ou 1-10
    max_level = Column(Integer, default=5)  # Échelle max
    comments = Column(String(2000), nullable=True)
    evaluation_date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    evaluator = relationship("User", foreign_keys=[evaluator_id])


class CompetenceTemplate(Base):
    """Modèle pour les templates de compétences (grille standard partagée)."""
    __tablename__ = 'competence_templates'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(500), nullable=False)  # Ex: "Piloter un projet"
    category = Column(String(255), nullable=False)  # Ex: "Gestion de projet", "Technique"
    description = Column(String(2000), nullable=True)
    display_order = Column(Integer, default=0)  # Ordre d'affichage
    semester = Column(String(10), nullable=True)  # Ex: "S1", "S2", "S3" (optionnel)
    is_active = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    creator = relationship("User", foreign_keys=[created_by])
    evaluations = relationship("CompetenceEvaluation", back_populates="template", cascade="all, delete")


class CompetenceEvaluation(Base):
    """Modèle pour les évaluations individuelles de compétences."""
    __tablename__ = 'competence_evaluations'

    id = Column(Integer, primary_key=True, index=True)
    competence_template_id = Column(Integer, ForeignKey('competence_templates.id', ondelete='CASCADE'), nullable=False)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    evaluator_id = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    rating = Column(Integer, nullable=False)  # 1-5 étoiles
    semester = Column(String(10), nullable=False)  # "S1", "S2", "S3", etc.
    comments = Column(String(2000), nullable=True)
    evaluation_date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    template = relationship("CompetenceTemplate", back_populates="evaluations")
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    evaluator = relationship("User", foreign_keys=[evaluator_id])


class SchoolCalendar(Base):
    """Modèle pour le calendrier école (MA5: Consulter le calendrier école)."""
    __tablename__ = 'school_calendar'

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(String(2000), nullable=True)
    event_type = Column(String(100), nullable=False)  # course, exam, absence, holiday, school_period, company_period, meeting
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=True)  # Null = tous
    promotion_id = Column(Integer, ForeignKey('promotions.id', ondelete='CASCADE'), nullable=True)
    is_all_day = Column(Boolean, default=False)
    location = Column(String(500), nullable=True)
    meeting_link = Column(String(500), nullable=True)  # Lien Teams/Zoom pour les réunions
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    promotion = relationship("Promotion", foreign_keys=[promotion_id])


# Table d'association pour les jurés
jury_member_table = Table(
    'jury_members',
    Base.metadata,
    Column('jury_id', Integer, ForeignKey('juries.id', ondelete='CASCADE'), primary_key=True),
    Column('user_id', Integer, ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('role', String(50), nullable=False),  # intervenant_externe, maitre_apprentissage, professeur, tuteur_pedagogique
    Column('created_at', DateTime, default=datetime.utcnow),
)


class DefenseSession(Base):
    """Modèle pour une session de soutenance."""
    __tablename__ = 'defense_sessions'

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)  # Ex: "Soutenances S6 - Promotion 2024"
    description = Column(String(2000), nullable=True)
    promotion_id = Column(Integer, ForeignKey('promotions.id', ondelete='CASCADE'), nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    location = Column(String(500), nullable=True)
    status = Column(String(50), default='draft')  # draft, scheduled, in_progress, completed
    created_by = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    promotion = relationship("Promotion", foreign_keys=[promotion_id])
    creator = relationship("User", foreign_keys=[created_by])
    defenses = relationship("Defense", back_populates="session", cascade="all, delete")
    juries = relationship("Jury", back_populates="session", cascade="all, delete")


class Defense(Base):
    """Modèle pour une soutenance d'apprenti."""
    __tablename__ = 'defenses'

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey('defense_sessions.id', ondelete='CASCADE'), nullable=False)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    jury_id = Column(Integer, ForeignKey('juries.id', ondelete='SET NULL'), nullable=True)
    title = Column(String(500), nullable=False)  # Titre du projet
    description = Column(String(2000), nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    location = Column(String(500), nullable=True)
    status = Column(String(50), default='scheduled')  # scheduled, in_progress, completed, evaluated
    grade = Column(String(10), nullable=True)  # Ex: "A", "B", "C", "16/20"
    feedback = Column(String(5000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    session = relationship("DefenseSession", back_populates="defenses")
    apprenti = relationship("User", foreign_keys=[apprenti_id])
    jury = relationship("Jury", back_populates="defenses")
    evaluations = relationship("DefenseEvaluation", back_populates="defense", cascade="all, delete")


class Jury(Base):
    """Modèle pour un jury de soutenance."""
    __tablename__ = 'juries'

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey('defense_sessions.id', ondelete='CASCADE'), nullable=False)
    title = Column(String(500), nullable=True)  # Ex: "Jury 1 - Matin"
    description = Column(String(2000), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    session = relationship("DefenseSession", back_populates="juries")
    members = relationship("User", secondary=jury_member_table)
    defenses = relationship("Defense", back_populates="jury")


class DefenseEvaluation(Base):
    """Modèle pour l'évaluation d'une soutenance par un juré."""
    __tablename__ = 'defense_evaluations'

    id = Column(Integer, primary_key=True, index=True)
    defense_id = Column(Integer, ForeignKey('defenses.id', ondelete='CASCADE'), nullable=False)
    evaluator_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    rating = Column(Integer, nullable=False)  # 0-20 ou 1-5
    technical_score = Column(Integer, nullable=True)  # Score technique
    presentation_score = Column(Integer, nullable=True)  # Score présentation
    comments = Column(String(5000), nullable=True)
    evaluation_date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relations
    defense = relationship("Defense", back_populates="evaluations")
    evaluator = relationship("User", foreign_keys=[evaluator_id])


class Evaluation(Base):
    """Modèle pour les évaluations des apprentis par les MA/tuteurs."""
    __tablename__ = 'evaluations'

    id = Column(Integer, primary_key=True, index=True)
    ma_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    apprenti_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    deliverable_id = Column(Integer, ForeignKey('deliverables.id', ondelete='SET NULL'), nullable=True)
    journal_id = Column(Integer, ForeignKey('journals_formation.id', ondelete='SET NULL'), nullable=True)
    score = Column(Integer, nullable=False)  # 0-20
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relations
    ma = relationship("User", foreign_keys=[ma_id], backref="evaluations_given")
    apprenti = relationship("User", foreign_keys=[apprenti_id], backref="evaluations_received")
    deliverable = relationship("Deliverable", backref="evaluations")
    journal = relationship("JournalDeFormation", backref="evaluations")


class Notification(Base):
    """Modèle pour les notifications système."""
    __tablename__ = 'notifications'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    type = Column(String(50), nullable=False)  # zone_opened, deliverable_submitted, journal_submitted, evaluated
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=True)
    related_type = Column(String(50), nullable=True)  # deliverable, journal, zone, calendar
    related_id = Column(Integer, nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # Relations
    user = relationship("User", backref="notifications")
