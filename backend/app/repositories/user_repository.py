from typing import Any, Dict, Optional, List
from datetime import datetime

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.role import UserRole
from app.models.user import User


class UserRepository:
    """Repository pour l'accès aux utilisateurs en base MongoDB.

    Cette couche encapsule toutes les opérations CRUD sur la collection
    `users` et réalise les conversions entre documents MongoDB et instances
    du modèle `User`.
    """

    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["users"]

    async def init_indexes(self) -> None:
        """Initialise les index nécessaires pour les performances et la
        contrainte d'unicité (email).
        """
        await self.collection.create_index("email", unique=True)
        await self.collection.create_index("role")

    async def get_by_email(self, email: str) -> Optional[User]:
        """Retourne l'utilisateur correspondant à l'email, ou None."""
        doc = await self.collection.find_one({"email": email})
        return User.from_dict(doc) if doc else None

    async def get_by_id(self, user_id: str) -> Optional[User]:
        """Retourne l'utilisateur correspondant à l'ID Mongo, ou None."""
        if not ObjectId.is_valid(user_id):
            return None
        doc = await self.collection.find_one({"_id": ObjectId(user_id)})
        return User.from_dict(doc) if doc else None

    async def create_user(self, user: User) -> User:
        """Insère un nouvel utilisateur et retourne l'instance créée."""
        doc = user.to_dict()
        result = await self.collection.insert_one(doc)
        return await self.get_by_id(str(result.inserted_id))

    async def update_user(self, user_id: str, update_data: Dict[str, Any]) -> Optional[User]:
        """Met à jour un utilisateur et retourne l'utilisateur à jour.

        Si aucun document n'est modifié, retourne None.
        """
        if not ObjectId.is_valid(user_id):
            return None

        update_data["updated_at"] = datetime.utcnow()
        result = await self.collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": update_data},
        )
        if result.modified_count == 0:
            return None
        return await self.get_by_id(user_id)

    async def delete_user(self, user_id: str) -> bool:
        """Supprime un utilisateur par ID. Retourne True si supprimé."""
        if not ObjectId.is_valid(user_id):
            return False
        result = await self.collection.delete_one({"_id": ObjectId(user_id)})
        return result.deleted_count > 0

    async def list_users(self, skip: int = 0, limit: int = 100, role: Optional[UserRole] = None) -> List[User]:
        """Liste les utilisateurs avec pagination; filtre optionnel par rôle."""
        filter_query = {}
        if role:
            filter_query["role"] = role.value

        cursor = self.collection.find(filter_query).skip(skip).limit(limit)
        users = await cursor.to_list(length=limit)
        return [User.from_dict(user) for user in users]

    async def count_users(self, role: Optional[UserRole] = None) -> int:
        """Compte les utilisateurs, optionnellement filtrés par rôle."""
        filter_query = {}
        if role:
            filter_query["role"] = role.value
        return await self.collection.count_documents(filter_query)

    async def set_temp_password(self, user_id: str, hashed_password: str) -> Optional[User]:
        """Définit un mot de passe temporaire (is_temp_password=True)."""
        return await self.update_user(
            user_id,
            {"hashed_password": hashed_password, "is_temp_password": True},
        )

    async def update_password(self, user_id: str, hashed_password: str) -> Optional[User]:
        """Met à jour le mot de passe et marque le flag `is_temp_password` à False."""
        return await self.update_user(
            user_id, {"hashed_password": hashed_password, "is_temp_password": False}
        )
