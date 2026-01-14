
from datetime import datetime, timedelta
from typing import Any, Dict, Optional
import secrets
import string

from app.core.security import create_access_token, get_password_hash, verify_password
from app.repositories.sql_repositories import UserRepository, RevokedTokenRepository
from app.db.sql_models import User, UserRole
from app.utils.mailer import send_password_reset_email


class AuthService:
    def __init__(self, user_repository: UserRepository, revoked_token_repository: RevokedTokenRepository):
        self.user_repository = user_repository
        self.revoked_token_repository = revoked_token_repository

    async def authenticate(self, email: str, password: str) -> Optional[User]:
        """Authentifie un utilisateur avec email et mot de passe."""
        user = self.user_repository.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        # Mettre à jour la date/heure de dernière connexion
        # Mettre à jour la date/heure de dernière connexion et récupérer l'objet mis à jour
        try:
            updated = self.user_repository.update_last_login(str(user.id))
            if updated:
                user = updated
        except Exception:
            # Ne pas empêcher l'authentification si la mise à jour échoue
            pass
        return user

    async def get_user_by_id(self, user_id: str) -> Optional[User]:
        """Récupère un utilisateur par son ID."""
        return self.user_repository.get_by_id(user_id)

    async def revoke_token(self, token: str, user_id: str, expires_at: datetime) -> None:
        """Révoque un token JWT."""
        self.revoked_token_repository.add(token, user_id, expires_at)

    async def is_token_revoked(self, token: str) -> bool:
        """Vérifie si un token est révoqué."""
        return self.revoked_token_repository.is_revoked(token)

    def generate_temp_password(self, length: int = 12) -> str:
        """Génère un mot de passe temporaire aléatoire."""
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
    ) -> tuple[User, str]:
        """Crée un nouvel utilisateur avec un mot de passe temporaire.
        
        Retourne le tuple (user, temporary_password)
        """
        temp_password = self.generate_temp_password()
        
        user = self.user_repository.create(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=UserRole(role),
            hashed_password=get_password_hash(temp_password),
            is_temp_password=True,
        )
        
        return user, temp_password

    async def ensure_admin_user(
        self,
        email: str,
        password: str,
        *,
        full_name: Optional[str] = None,
        role: Optional[str] = None,
    ) -> None:
        """Crée un utilisateur administrateur initial si absent."""
        existing = self.user_repository.get_by_email(email)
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

        self.user_repository.create(
            email=email,
            first_name=first_name or "Admin",
            last_name=last_name or "",
            role=user_role,
            hashed_password=get_password_hash(password),
        )

    def serialize_user(self, user: User) -> Dict[str, Any]:
        """Retourne une représentation sérialisée de l'utilisateur."""
        first_name = user.first_name
        last_name = user.last_name
        full_name = f"{first_name or ''} {last_name or ''}".strip() or None
        return {
            "id": str(user.id),
            "email": user.email,
            "first_name": first_name,
            "last_name": last_name,
            "full_name": full_name,
            "role": user.role.value if user.role else None,
            "is_temp_password": bool(getattr(user, "is_temp_password", False)),
            "is_active": bool(getattr(user, "is_active", False)),
            "last_login": user.last_login_at.isoformat() if getattr(user, "last_login_at", None) else None,
            # Assignment fields
            "etablissement_id": getattr(user, "etablissement_id", None),
            "promotion_id": getattr(user, "promotion_id", None),
            # Profile fields
            "civility": getattr(user, "civility", None),
            "phone": getattr(user, "phone", None),
            "birthDate": getattr(user, "birthDate", None),
            "nationality": getattr(user, "nationality", None),
            "address": getattr(user, "address", None),
            "city": getattr(user, "city", None),
            "postalCode": getattr(user, "postalCode", None),
            "socialSecurityNumber": getattr(user, "socialSecurityNumber", None),
        }

    async def send_password_reset_email(self, email: str) -> None:
        """Envoie un email de réinitialisation de mot de passe."""
        user = self.user_repository.get_by_email(email)
        if not user:
            # Pour des raisons de sécurité, ne pas révéler que l'utilisateur n'existe pas
            return
        
        # Créer un token avec expiration de 1 heure
        reset_token = create_access_token(
            {"sub": str(user.id), "email": user.email, "type": "password_reset"},
            expires_delta=timedelta(hours=1)
        )
        
        full_name = f"{user.first_name or ''} {user.last_name or ''}".strip() or "Utilisateur"
        send_password_reset_email(user.email, full_name, reset_token)

    async def reset_user_password(self, user_id: str, new_password: str) -> None:
        """Réinitialise le mot de passe d'un utilisateur."""
        user = self.user_repository.get_by_id(user_id)
        if not user:
            raise ValueError("Utilisateur introuvable")
        
        # Mettre à jour le mot de passe (la méthode met déjà is_temp_password à False)
        hashed_password = get_password_hash(new_password)
        self.user_repository.update_password(user_id, hashed_password)
