
from datetime import datetime
from typing import List, Optional
import secrets
import string

from app.core.security import get_password_hash, verify_password
from app.db.sql_models import UserRole
from app.db.sql_models import User
from app.repositories.sql_repositories import UserRepository


class UserService:
    """Service métier pour la gestion des utilisateurs avec SQLAlchemy.

    Cette couche encapsule la logique applicative (règles de création,
    génération du mot de passe temporaire, vérification des droits, etc.) et
    orchestre les appels aux repositories.
    """

    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository

    def generate_temp_password(self, length: int = 12) -> str:
        """Génère un mot de passe temporaire sécurisé respectant une politique
        minimale (majuscules, minuscules, chiffres, caractère spécial).
        """
        alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
        while True:
            password = "".join(secrets.choice(alphabet) for _ in range(length))
            if (
                any(c.islower() for c in password)
                and any(c.isupper() for c in password)
                and any(c.isdigit() for c in password)
                and any(c in "!@#$%^&*" for c in password)
            ):
                return password

    async def create_user(
        self,
        email: str,
        first_name: str,
        last_name: str,
        role: UserRole,
        created_by: str,
    ) -> tuple[User, str]:
        """Crée un nouvel utilisateur et retourne un tuple (user, temp_password).

        Vérifie que l'utilisateur `created_by` est une coordinatrice.
        """
        # Vérifier si l'utilisateur créateur est une coordinatrice
        creator = await self.user_repository.get_by_id(created_by)
        if not creator or creator.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule une coordinatrice peut créer des utilisateurs")

        # Générer un mot de passe temporaire
        temp_password = self.generate_temp_password()

        # Créer l'utilisateur
        user = await self.user_repository.create(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=role,
            hashed_password=get_password_hash(temp_password),
        )

        return user, temp_password

    async def change_password(
        self, user_id: str, current_password: str, new_password: str
    ) -> Optional[User]:
        """Change le mot de passe d'un utilisateur en vérifiant l'ancien."""
        user = await self.user_repository.get_by_id(user_id)
        if not user:
            return None

        if not verify_password(current_password, user.hashed_password):
            raise ValueError("Mot de passe actuel incorrect")

        if current_password == new_password:
            raise ValueError("Le nouveau mot de passe doit être différent de l'ancien")

        updated_user = await self.user_repository.update_password(
            user_id, get_password_hash(new_password)
        )
        return updated_user

    async def change_temp_password(
        self, user_id: str, temp_password: str, new_password: str
    ) -> Optional[User]:
        """Permet de remplacer le mot de passe temporaire lors de la première connexion."""
        user = await self.user_repository.get_by_id(user_id)
        if not user:
            return None

        if not user.first_login_done is False:
            raise ValueError("Ce n'est pas un mot de passe temporaire")

        if not verify_password(temp_password, user.hashed_password):
            raise ValueError("Mot de passe temporaire incorrect")

        if temp_password == new_password:
            raise ValueError("Le nouveau mot de passe doit être différent du mot de passe temporaire")

        updated_user = await self.user_repository.update_password(
            user_id, get_password_hash(new_password)
        )
        return updated_user

    async def reset_temp_password(self, user_id: str, requesting_user_id: str) -> tuple[User, str]:
        """Régénère un mot de passe temporaire pour un utilisateur (coordinatrice uniquement)."""
        # Vérifier que le demandeur est une coordinatrice
        creator = await self.user_repository.get_by_id(requesting_user_id)
        if not creator or creator.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule une coordinatrice peut réinitialiser le mot de passe d'un utilisateur")
        user = await self.user_repository.get_by_id(user_id)
        if not user:
            raise ValueError("Utilisateur introuvable")
        temp_password = self.generate_temp_password()
        updated_user = await self.user_repository.update_temp_password(user_id, temp_password)
        return updated_user, temp_password

    async def get_user_details(
        self, user_id: str, requesting_user_id: str
    ) -> Optional[User]:
        """Récupère les détails d'un utilisateur selon les permissions du demandeur.

        - La coordinatrice voit tous les utilisateurs
        - L'utilisateur voit ses propres données
        - Les responsables voient uniquement leurs apprentis
        """
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        target_user = await self.user_repository.get_by_id(user_id)

        if not requesting_user or not target_user:
            return None

        # La coordinatrice peut voir tous les utilisateurs
        if requesting_user.role == UserRole.COORDINATRICE:
            return target_user

        # Un utilisateur peut voir ses propres informations
        if requesting_user_id == user_id:
            return target_user

        # Vérifier les relations pour les autres rôles
        if requesting_user.role in [
            UserRole.TUTEUR_PEDAGOGIQUE,
            UserRole.MAITRE_APPRENTISSAGE,
            UserRole.RH_ENTREPRISE,
        ]:
            # Vérifier si l'utilisateur est dans les apprentis responsables
            if target_user in requesting_user.apprenti_responsable:
                return target_user

        return None

    async def list_users(
        self,
        requesting_user_id: str,
        skip: int = 0,
        limit: int = 100,
        role: Optional[UserRole] = None,
    ) -> List[User]:
        """Liste les utilisateurs si le demandeur a le droit (coordinatrice)."""
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user:
            return []

        # Seule la coordinatrice peut lister tous les utilisateurs
        if requesting_user.role != UserRole.COORDINATRICE:
            return []

        if role:
            return await self.user_repository.list_by_role(role, skip, limit)
        return await self.user_repository.list_all(skip, limit)

    async def delete_user(self, user_id: str, requesting_user_id: str) -> bool:
        """Supprime un utilisateur après vérification des permissions."""
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user or requesting_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule une coordinatrice peut supprimer des utilisateurs")

        return await self.user_repository.delete(user_id)
