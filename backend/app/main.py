from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.database import init_db, SessionLocal
from app.repositories.sql_repositories import UserRepository, RevokedTokenRepository
from app.routes import auth, health, resources, users, relations
from app.services.auth_service import AuthService
from app.services.user_service import UserService
from app.services.relation_service import RelationService


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize PostgreSQL database
    init_db()
    
    # Create database session
    db = SessionLocal()
    
    try:
        user_repository = UserRepository(db)
        revoked_token_repository = RevokedTokenRepository(db)
        
        # Configuration des services
        auth_service = AuthService(user_repository, revoked_token_repository)
        user_service = UserService(user_repository)
        relation_service = RelationService(user_repository)
        
        app.state.db = db
        app.state.user_repository = user_repository
        app.state.revoked_token_repository = revoked_token_repository
        app.state.auth_service = auth_service
        app.state.user_service = user_service
        app.state.relation_service = relation_service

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
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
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
