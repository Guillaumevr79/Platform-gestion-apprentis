from contextlib import asynccontextmanager
import os
import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Add backend dir to path for imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.db.database import init_db, SessionLocal
from app.repositories.sql_repositories import (
    UserRepository, RevokedTokenRepository, JournalRepository,
    DeliverableRepository, CommentRepository, CompetenceRepository,
    SchoolCalendarRepository, CompetenceTemplateRepository,
    CompetenceEvaluationRepository, DepositZoneTemplateRepository,
    DepositZoneRepository, PedagogicalDocumentRepository,
    ConversationRepository, MessageRepository
)
from app.routes import (
    auth, health, resources, users, relations, journals, deliverables,
    comments, competences, calendar, competence_evaluations, competence_templates, admin, super_admin, deposit_zones, upload, defense, pedagogical_documents, chat, evaluation, notification, email_notifications
)
from app.services.auth_service import AuthService
from app.services.user_service import UserService
from app.services.relation_service import RelationService
from app.services.journal_service import JournalService
from app.services.deliverable_service import DeliverableService
from app.services.comment_service import CommentService
from app.services.competence_service import CompetenceService
from app.services.calendar_service import CalendarService
from app.services.competence_evaluation_service import CompetenceEvaluationService
from app.services.competence_template_service import CompetenceTemplateService
from app.services.deposit_zone_service import DepositZoneService
from app.services.defense_service import DefenseService
from app.services.pedagogical_document_service import PedagogicalDocumentService
from app.services.chat_service import ChatService
from app.utils.chat_ws import ChatConnectionManager


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize PostgreSQL database
    # init_db()  # Disabled: Using Alembic for migrations instead
    
    # Create database session
    db = SessionLocal()
    
    try:
        # Repositories
        user_repository = UserRepository(db)
        revoked_token_repository = RevokedTokenRepository(db)
        journal_repository = JournalRepository(db)
        deliverable_repository = DeliverableRepository(db)
        comment_repository = CommentRepository(db)
        competence_repository = CompetenceRepository(db)
        calendar_repository = SchoolCalendarRepository(db)
        competence_template_repository = CompetenceTemplateRepository(db)
        competence_evaluation_repository = CompetenceEvaluationRepository(db)
        pedagogical_document_repository = PedagogicalDocumentRepository(db)
        conversation_repository = ConversationRepository(db)
        message_repository = MessageRepository(db)
        
        # Configuration des services
        auth_service = AuthService(user_repository, revoked_token_repository)
        user_service = UserService(user_repository)
        relation_service = RelationService(user_repository)
        journal_service = JournalService(journal_repository, user_repository)
        deliverable_service = DeliverableService(deliverable_repository, user_repository)
        comment_service = CommentService(comment_repository, journal_repository, deliverable_repository, user_repository)
        competence_service = CompetenceService(competence_repository, user_repository)
        calendar_service = CalendarService(calendar_repository, user_repository)
        competence_evaluation_service = CompetenceEvaluationService(
            competence_evaluation_repository,
            competence_template_repository,
            user_repository
        )
        competence_template_service = CompetenceTemplateService(
            competence_template_repository,
            user_repository
        )
        pedagogical_document_service = PedagogicalDocumentService(pedagogical_document_repository)
        chat_service = ChatService(user_repository, conversation_repository, message_repository)
        # Deposit zones repositories & service
        deposit_zone_template_repository = DepositZoneTemplateRepository(db)
        deposit_zone_repository = DepositZoneRepository(db)
        deposit_zone_service = DepositZoneService(deposit_zone_template_repository, deposit_zone_repository, user_repository)
        
        # Defense service
        defense_service = DefenseService(db)
        
        # State management
        app.state.db = db
        app.state.db_session = db  # Alias pour les routes admin
        app.state.user_repository = user_repository
        app.state.revoked_token_repository = revoked_token_repository
        app.state.auth_service = auth_service
        app.state.user_service = user_service
        app.state.relation_service = relation_service
        app.state.journal_service = journal_service
        app.state.deliverable_service = deliverable_service
        app.state.comment_service = comment_service
        app.state.competence_service = competence_service
        app.state.calendar_service = calendar_service
        app.state.competence_evaluation_service = competence_evaluation_service
        app.state.competence_template_service = competence_template_service
        app.state.pedagogical_document_service = pedagogical_document_service
        app.state.deposit_zone_service = deposit_zone_service
        app.state.defense_service = defense_service
        app.state.chat_service = chat_service
        app.state.chat_manager = ChatConnectionManager()

        # Create admin user if configured
        if settings.admin_email and settings.admin_password:
            await auth_service.ensure_admin_user(
                settings.admin_email,
                settings.admin_password,
                full_name="Administrateur SIGL",
            )

        yield
    finally:
        db.close()


app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

# Add CORS middleware FIRST - before routes
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost",
        "http://127.0.0.1",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=3600,
)

# Include routers AFTER middleware
app.include_router(health.router, prefix=settings.api_prefix)
app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(resources.router, prefix=settings.api_prefix)
app.include_router(users.router, prefix=settings.api_prefix)
app.include_router(relations.router, prefix=settings.api_prefix)
# Nouvelles routes pour user stories MA1-MA5
app.include_router(journals.router, prefix=settings.api_prefix)
app.include_router(deliverables.router, prefix=settings.api_prefix)
app.include_router(comments.router, prefix=settings.api_prefix)
app.include_router(deposit_zones.router, prefix=settings.api_prefix)
# Documents pedagogiques
app.include_router(pedagogical_documents.router, prefix=settings.api_prefix)
# Messagerie
app.include_router(chat.router, prefix=settings.api_prefix)
# Upload de fichiers
app.include_router(upload.router, prefix=f"{settings.api_prefix}/uploads", tags=["uploads"])
# Nouveau système de compétences (grille partagée) - AVANT l'ancien router
app.include_router(competence_templates.router, prefix=settings.api_prefix)
app.include_router(competence_evaluations.router, prefix=settings.api_prefix)
# Ancien système de compétences (deprecated) - APRÈS pour éviter les conflits
app.include_router(competences.router, prefix=settings.api_prefix)
app.include_router(calendar.router, prefix=settings.api_prefix)
# Routes pour les défenses et soutenances
app.include_router(defense.router, prefix=settings.api_prefix)
# Routes pour les évaluations et notifications
app.include_router(evaluation.router, prefix=settings.api_prefix)
app.include_router(notification.router, prefix=settings.api_prefix)
app.include_router(email_notifications.router, prefix=settings.api_prefix)
# Routes d'administration
app.include_router(admin.router, prefix=settings.api_prefix, tags=["admin"])
app.include_router(super_admin.router, prefix=settings.api_prefix, tags=["super-admin"])


@app.middleware("http")
async def reset_db_session(request, call_next):
    """Rollback any failed transaction from previous request on the shared session."""
    db = getattr(app.state, "db", None)
    if db:
        try:
            db.rollback()
        except Exception:
            pass
    response = await call_next(request)
    return response
