from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.mongo import connect, disconnect
from app.repositories.revoked_token_repository import RevokedTokenRepository
from app.repositories.user_repository import UserRepository
from app.routes import auth, health, resources
from app.services.auth_service import AuthService


@asynccontextmanager
async def lifespan(app: FastAPI):
    client, db = await connect()
    user_repository = UserRepository(db)
    revoked_token_repository = RevokedTokenRepository(db)
    await user_repository.init_indexes()
    await revoked_token_repository.init_indexes()
    auth_service = AuthService(user_repository, revoked_token_repository)

    if settings.admin_email and settings.admin_password:
        await auth_service.ensure_admin_user(
            settings.admin_email,
            settings.admin_password,
            full_name="Administrateur SIGL",
        )

    app.state.mongo_client = client
    app.state.db = db
    app.state.user_repository = user_repository
    app.state.revoked_token_repository = revoked_token_repository
    app.state.auth_service = auth_service

    yield

    disconnect(client)


app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix=settings.api_prefix)
app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(resources.router, prefix=settings.api_prefix)
