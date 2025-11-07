from datetime import datetime
import hashlib

from motor.motor_asyncio import AsyncIOMotorDatabase


class RevokedTokenRepository:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db["revoked_tokens"]

    async def init_indexes(self) -> None:
        # TTL index ensures revoked tokens disappear once expired
        await self.collection.create_index("expires_at", expireAfterSeconds=0)

    @staticmethod
    def _hash_token(token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    async def add(self, token: str, expires_at: datetime) -> None:
        hashed = self._hash_token(token)
        await self.collection.update_one(
            {"token": hashed},
            {"$set": {"token": hashed, "expires_at": expires_at}},
            upsert=True,
        )

    async def exists(self, token: str) -> bool:
        hashed = self._hash_token(token)
        document = await self.collection.find_one({"token": hashed})
        return document is not None
