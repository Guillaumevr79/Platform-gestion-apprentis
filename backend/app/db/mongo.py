from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import settings


async def connect():
    client = AsyncIOMotorClient(settings.mongo_uri)
    db = client.get_default_database()
    await client.admin.command("ping")
    return client, db


def disconnect(client: AsyncIOMotorClient) -> None:
    client.close()
