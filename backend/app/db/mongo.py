from motor.motor_asyncio import AsyncIOMotorClient
from os import getenv

async def connect():
    uri = getenv("MONGO_URI", "mongodb://mongo:27017/sigl")
    client = AsyncIOMotorClient(uri)
    db = client.get_default_database()
    await client.admin.command("ping")
    return client, db
