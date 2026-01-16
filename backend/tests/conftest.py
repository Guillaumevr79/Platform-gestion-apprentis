from datetime import timedelta
from typing import Dict, Optional

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.security import create_access_token
from app.routes import auth, resources


TEST_USER: Dict[str, str] = {
    "_id": "507f1f77bcf86cd799439011",
    "email": "test@example.com",
    "full_name": "Test Admin",
    "role": "admin",
}


DEFAULT_USERS = {
    "admin": TEST_USER,
    "manager": {
        "_id": "507f1f77bcf86cd799439012",
        "email": "manager@example.com",
        "full_name": "Test Manager",
        "role": "manager",
    },
    "learner": {
        "_id": "507f1f77bcf86cd799439013",
        "email": "learner@example.com",
        "full_name": "Test Learner",
        "role": "learner",
    },
}


class FakeAuthService:
    def __init__(self):
        self.revoked_tokens: set[str] = set()
        self.users: Dict[str, Dict[str, str]] = {user["_id"]: user.copy() for user in DEFAULT_USERS.values()}
        self.authenticated_user_id: Optional[str] = TEST_USER["_id"]

    async def authenticate(self, email: str, password: str):
        if not self.authenticated_user_id:
            return None
        return self.users.get(self.authenticated_user_id)

    async def get_user_by_id(self, user_id: str):
        return self.users.get(user_id)

    async def serialize_user(self, user: Dict[str, str]) -> Dict[str, str]:
        return {
            "_id": user["_id"],
            "email": user["email"],
            "full_name": user.get("full_name"),
            "role": user.get("role", "learner"),
        }

    async def revoke_token(self, token: str, expires_at):
        self.revoked_tokens.add(token)

    async def is_token_revoked(self, token: str) -> bool:
        return token in self.revoked_tokens


@pytest.fixture
def fake_auth_service() -> FakeAuthService:
    return FakeAuthService()


@pytest.fixture
def client(fake_auth_service: FakeAuthService):
    app = FastAPI()
    app.include_router(auth.router, prefix=settings.api_prefix)
    app.include_router(resources.router, prefix=settings.api_prefix)
    app.state.auth_service = fake_auth_service

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def token_factory():
    def _create_token(
        *,
        user_role: str = "admin",
        expires_delta: Optional[timedelta] = None,
        override_payload: Optional[Dict] = None,
    ):
        base_user = DEFAULT_USERS.get(user_role, TEST_USER)
        payload = {
            "sub": base_user["_id"],
            "email": base_user["email"],
            "role": base_user["role"],
        }
        if override_payload:
            payload.update(override_payload)
        return create_access_token(payload, expires_delta=expires_delta)

    return _create_token


@pytest.fixture
def auth_token(token_factory):
    return token_factory()


@pytest.fixture
def expired_token(token_factory):
    return token_factory(expires_delta=timedelta(minutes=-5))
