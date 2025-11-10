
from datetime import datetime
from typing import Any, Dict, Optional

from app.core.security import get_password_hash, verify_password
from app.repositories.revoked_token_repository import RevokedTokenRepository
from app.repositories.user_repository import UserRepository
from app.models.user import User
from app.models.role import UserRole


class AuthService:
    def __init__(self, user_repository: UserRepository, revoked_token_repository: RevokedTokenRepository):
        self.user_repository = user_repository
        self.revoked_token_repository = revoked_token_repository

    async def authenticate(self, email: str, password: str) -> Optional[Dict[str, Any]]:
        user = await self.user_repository.get_by_email(email)
        if not user:
            return None
        # `user` is a Pydantic `User` model; access attributes directly
        if not verify_password(password, getattr(user, "hashed_password", "")):
            return None
        return user

    async def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        return await self.user_repository.get_by_id(user_id)

    async def revoke_token(self, token: str, expires_at: datetime) -> None:
        await self.revoked_token_repository.add(token, expires_at)

    async def is_token_revoked(self, token: str) -> bool:
        return await self.revoked_token_repository.exists(token)

    def generate_temp_password(self, length: int = 12) -> str:
        """Génère un mot de passe temporaire aléatoire."""
        import secrets
        import string
        alphabet = string.ascii_letters + string.digits + "@#$%"
        while True:
            password = ''.join(secrets.choice(alphabet) for _ in range(length))
            if (any(c.islower() for c in password) 
                and any(c.isupper() for c in password) 
                and any(c.isdigit() for c in password)
                and any(c in "@#$%" for c in password)):
                return password

    async def create_user_with_temp_password(
        self,
        email: str,
        first_name: str,
        last_name: str,
        role: str,
    ) -> tuple[Dict[str, Any], str]:
        """Crée un nouvel utilisateur avec un mot de passe temporaire.
        
        Retourne le tuple (user_data, temporary_password)
        """
        temp_password = self.generate_temp_password()
        
        user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=UserRole(role),
            hashed_password=get_password_hash(temp_password),
            is_temp_password=True,
        )
        
        created_user = await self.user_repository.create_user(user)
        return self.serialize_user(created_user), temp_password

    async def ensure_admin_user(
        self,
        email: str,
        password: str,
        *,
        full_name: Optional[str] = None,
        role: Optional[str] = None,
    ) -> None:
        """Crée un utilisateur administrateur initial si absent.

        Construit une instance `User` attendue par le repository et évite de
        passer un simple dict (qui provoquait `dict` sans `to_dict`).
        """
        existing = await self.user_repository.get_by_email(email)
        if existing:
            return

        # Déterminer le rôle : par défaut, la coordinatrice
        user_role = UserRole.COORDINATRICE if role is None else UserRole(role)

        # Tenter de séparer un full_name en prénom/nom si fourni
        first_name = None
        last_name = None
        if full_name:
            parts = full_name.split(None, 1)
            first_name = parts[0]
            last_name = parts[1] if len(parts) > 1 else ""

        user = User(
            email=email,
            first_name=first_name or "Admin",
            last_name=last_name or "",
            role=user_role,
            hashed_password=get_password_hash(password),
            is_temp_password=False,
        )

        await self.user_repository.create_user(user)

    async def serialize_user(self, user: User | Dict[str, Any]) -> Dict[str, Any]:
        """Retourne une représentation sérialisée de l'utilisateur.

        Accepte soit l'instance `User` (Pydantic) retournée par le repository,
        soit un dict déjà sérialisé.
        """
        if isinstance(user, dict):
            first_name = user.get("first_name")
            last_name = user.get("last_name")
            full_name = user.get("full_name") or (f"{first_name} {last_name}".strip() if (first_name or last_name) else None)
            return {
                "_id": str(user.get("_id") or user.get("id")),
                "email": user.get("email"),
                "first_name": first_name,
                "last_name": last_name,
                "full_name": full_name,
                "role": user.get("role"),
            }

        # Pydantic User model
        first_name = getattr(user, "first_name", None)
        last_name = getattr(user, "last_name", None)
        full_name = f"{first_name or ''} {last_name or ''}".strip() or None
        return {
            "_id": getattr(user, "id", None) or getattr(user, "_id", None),
            "email": user.email,
            "first_name": first_name,
            "last_name": last_name,
            "full_name": full_name,
            "role": getattr(user.role, "value", user.role) if user.role is not None else None,
        }
