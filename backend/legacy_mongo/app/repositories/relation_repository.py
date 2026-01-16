from typing import Any, Dict, Optional, List
from datetime import datetime

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.relation import UserRelation
from app.models.role import UserRole


class UserRelationRepository:
    """Repository pour gérer les relations apprenti <-> responsable.

    Fournit les opérations CRUD et des méthodes utilitaires pour retrouver
    rapidement les relations par apprenti ou par responsable.
    """

    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["user_relations"]

    async def init_indexes(self) -> None:
        """Installe les index utiles pour optimiser les requêtes courantes."""
        # Index pour rechercher rapidement les relations d'un apprenti
        await self.collection.create_index("apprenti_id")
        # Index pour rechercher rapidement les relations d'un responsable
        await self.collection.create_index("responsable_id")
        # Index unique pour éviter les doublons de relations du même type
        await self.collection.create_index(
            [("apprenti_id", 1), ("responsable_id", 1), ("relation_type", 1)],
            unique=True,
        )

    async def create_relation(self, relation: UserRelation) -> UserRelation:
        """Insère une nouvelle relation et retourne l'instance créée."""
        doc = relation.to_dict()
        result = await self.collection.insert_one(doc)
        return await self.get_by_id(str(result.inserted_id))

    async def get_by_id(self, relation_id: str) -> Optional[UserRelation]:
        """Récupère une relation par son ID Mongo."""
        if not ObjectId.is_valid(relation_id):
            return None
        doc = await self.collection.find_one({"_id": ObjectId(relation_id)})
        return UserRelation.from_dict(doc) if doc else None

    async def update_relation(self, relation_id: str, update_data: Dict[str, Any]) -> Optional[UserRelation]:
        """Met à jour une relation et retourne la relation mise à jour."""
        if not ObjectId.is_valid(relation_id):
            return None

        update_data["updated_at"] = datetime.utcnow()
        result = await self.collection.update_one({"_id": ObjectId(relation_id)}, {"$set": update_data})
        if result.modified_count == 0:
            return None
        return await self.get_by_id(relation_id)

    async def delete_relation(self, relation_id: str) -> bool:
        """Supprime une relation par ID."""
        if not ObjectId.is_valid(relation_id):
            return False
        result = await self.collection.delete_one({"_id": ObjectId(relation_id)})
        return result.deleted_count > 0

    async def get_apprenti_relations(self, apprenti_id: str, active_only: bool = True) -> List[UserRelation]:
        """Récupère toutes les relations d'un apprenti (actives par défaut)."""
        if not ObjectId.is_valid(apprenti_id):
            return []

        filter_query = {"apprenti_id": ObjectId(apprenti_id)}
        if active_only:
            filter_query["active"] = True

        cursor = self.collection.find(filter_query)
        relations = await cursor.to_list(length=None)
        return [UserRelation.from_dict(rel) for rel in relations]

    async def get_responsable_relations(self, responsable_id: str, active_only: bool = True) -> List[UserRelation]:
        """Récupère toutes les relations où l'utilisateur est responsable."""
        if not ObjectId.is_valid(responsable_id):
            return []

        filter_query = {"responsable_id": ObjectId(responsable_id)}
        if active_only:
            filter_query["active"] = True

        cursor = self.collection.find(filter_query)
        relations = await cursor.to_list(length=None)
        return [UserRelation.from_dict(rel) for rel in relations]

    async def get_relation(self, apprenti_id: str, responsable_id: str, relation_type: str) -> Optional[UserRelation]:
        """Récupère une relation précise entre un apprenti et un responsable."""
        if not (ObjectId.is_valid(apprenti_id) and ObjectId.is_valid(responsable_id)):
            return None

        doc = await self.collection.find_one({
            "apprenti_id": ObjectId(apprenti_id),
            "responsable_id": ObjectId(responsable_id),
            "relation_type": relation_type,
        })
        return UserRelation.from_dict(doc) if doc else None

    async def deactivate_previous_relations(self, apprenti_id: str, relation_type: str) -> int:
        """Désactive toutes les relations antérieures d'un type donné pour l'apprenti.

        Retourne le nombre de documents modifiés.
        """
        if not ObjectId.is_valid(apprenti_id):
            return 0

        result = await self.collection.update_many(
            {"apprenti_id": ObjectId(apprenti_id), "relation_type": relation_type, "active": True},
            {"$set": {"active": False, "updated_at": datetime.utcnow()}},
        )
        return result.modified_count
