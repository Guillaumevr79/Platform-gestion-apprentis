from datetime import datetime
from typing import Any, Dict, Optional

from app.core.security import get_password_hash, verify_password
from app.repositories.revoked_token_repository import RevokedTokenRepository
from app.repositories.user_repository import UserRepository


class AuthService:
    def __init__(self, user_repository: UserRepository, revoked_token_repository: RevokedTokenRepository):
        self.user_repository = user_repository
        self.revoked_token_repository = revoked_token_repository

    async def authenticate(self, email: str, password: str) -> Optional[Dict[str, Any]]:
        user = await self.user_repository.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.get("hashed_password", "")):
            return None
        return user

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        return await self.user_repository.get_by_id(user_id)

    async def revoke_token(self, token: str, expires_at: datetime) -> None:
        await self.revoked_token_repository.add(token, expires_at)

    async def is_token_revoked(self, token: str) -> bool:
        return await self.revoked_token_repository.exists(token)

    async def ensure_admin_user(
        self,
        email: str,
        password: str,
        *,
        full_name: Optional[str] = None,
        role: str = "admin",
    ) -> None:
        existing = await self.user_repository.get_by_email(email)
        if existing:
            return

        payload = {
            "email": email,
            "full_name": full_name,
            "role": role,
            "hashed_password": get_password_hash(password),
        }
        await self.user_repository.create_user(payload)

    async def serialize_user(self, user: Dict[str, Any]) -> Dict[str, Any]:
        user_copy = {
            "_id": str(user["_id"]),
            "email": user["email"],
            "full_name": user.get("full_name"),
            "role": user.get("role", "learner"),
        }
        return user_copy
