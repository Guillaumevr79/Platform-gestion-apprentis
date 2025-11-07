from typing import Any, Dict, Optional

from motor.motor_asyncio import AsyncIOMotorDatabase


class UserRepository:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["users"]

    async def init_indexes(self) -> None:
        await self.collection.create_index("email", unique=True)

    async def get_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        return await self.collection.find_one({"email": email})

    async def get_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        from bson import ObjectId

        if not ObjectId.is_valid(user_id):
            return None
        return await self.collection.find_one({"_id": ObjectId(user_id)})

    async def create_user(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        result = await self.collection.insert_one(payload)
        return await self.collection.find_one({"_id": result.inserted_id})
