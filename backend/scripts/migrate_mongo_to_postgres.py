#!/usr/bin/env python3
"""
Migration script from MongoDB to PostgreSQL
Transfers data from MongoDB collections to PostgreSQL tables
"""
import asyncio
import os
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorClient
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys

# Add parent directory to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.db.sql_models import Base, User, RevokedToken, UserRole
from app.core.security import hash_password


class MigrationRunner:
    def __init__(self, mongo_uri: str, postgres_url: str):
        self.mongo_uri = mongo_uri
        self.postgres_url = postgres_url
        self.mongo_client = None
        self.mongo_db = None
        self.postgres_engine = None
        self.SessionLocal = None

    async def connect_mongo(self):
        """Connect to MongoDB"""
        self.mongo_client = AsyncIOMotorClient(self.mongo_uri)
        self.mongo_db = self.mongo_client["sigl_db"]
        print("✓ Connected to MongoDB")

    def connect_postgres(self):
        """Connect to PostgreSQL and create tables"""
        self.postgres_engine = create_engine(self.postgres_url, echo=False)
        # Create all tables
        Base.metadata.create_all(bind=self.postgres_engine)
        self.SessionLocal = sessionmaker(bind=self.postgres_engine)
        print("✓ Connected to PostgreSQL")
        print("✓ Tables created")

    async def migrate_users(self):
        """Migrate users from MongoDB to PostgreSQL"""
        mongo_users_collection = self.mongo_db["users"]
        postgres_session = self.SessionLocal()
        
        try:
            # Get all users from MongoDB
            mongo_users = await mongo_users_collection.find().to_list(length=None)
            
            if not mongo_users:
                print("⚠ No users found in MongoDB")
                return 0
            
            print(f"\n📦 Found {len(mongo_users)} users in MongoDB")
            
            migrated = 0
            for mongo_user in mongo_users:
                try:
                    # Map MongoDB user to PostgreSQL user
                    user = User(
                        id=str(mongo_user.get("_id", "")),
                        email=mongo_user.get("email", ""),
                        first_name=mongo_user.get("first_name", ""),
                        last_name=mongo_user.get("last_name", ""),
                        role=UserRole(mongo_user.get("role", "apprenti")),
                        hashed_password=mongo_user.get("hashed_password", ""),
                        temp_password=mongo_user.get("temp_password"),
                        temp_password_set_at=mongo_user.get("temp_password_set_at"),
                        is_active=mongo_user.get("is_active", True),
                        first_login_done=mongo_user.get("first_login_done", False),
                        created_at=mongo_user.get("created_at", datetime.utcnow()),
                        updated_at=mongo_user.get("updated_at", datetime.utcnow()),
                    )
                    
                    postgres_session.add(user)
                    migrated += 1
                    
                except Exception as e:
                    print(f"❌ Error migrating user {mongo_user.get('email')}: {e}")
                    continue
            
            postgres_session.commit()
            print(f"✓ Migrated {migrated}/{len(mongo_users)} users")
            return migrated
            
        except Exception as e:
            postgres_session.rollback()
            print(f"❌ Error during user migration: {e}")
            return 0
        finally:
            postgres_session.close()

    async def migrate_revoked_tokens(self):
        """Migrate revoked tokens from MongoDB to PostgreSQL"""
        mongo_tokens_collection = self.mongo_db["revoked_tokens"]
        postgres_session = self.SessionLocal()
        
        try:
            mongo_tokens = await mongo_tokens_collection.find().to_list(length=None)
            
            if not mongo_tokens:
                print("⚠ No revoked tokens found in MongoDB")
                return 0
            
            print(f"\n📦 Found {len(mongo_tokens)} revoked tokens in MongoDB")
            
            migrated = 0
            for mongo_token in mongo_tokens:
                try:
                    token = RevokedToken(
                        id=str(mongo_token.get("_id", "")),
                        token=mongo_token.get("token", ""),
                        user_id=mongo_token.get("user_id", ""),
                        revoked_at=mongo_token.get("revoked_at", datetime.utcnow()),
                        expires_at=mongo_token.get("expires_at", datetime.utcnow()),
                    )
                    
                    postgres_session.add(token)
                    migrated += 1
                    
                except Exception as e:
                    print(f"❌ Error migrating token: {e}")
                    continue
            
            postgres_session.commit()
            print(f"✓ Migrated {migrated}/{len(mongo_tokens)} revoked tokens")
            return migrated
            
        except Exception as e:
            postgres_session.rollback()
            print(f"❌ Error during token migration: {e}")
            return 0
        finally:
            postgres_session.close()

    async def run(self):
        """Run the complete migration"""
        try:
            print("🚀 Starting MongoDB → PostgreSQL Migration\n")
            
            await self.connect_mongo()
            self.connect_postgres()
            
            users_count = await self.migrate_users()
            tokens_count = await self.migrate_revoked_tokens()
            
            print("\n" + "="*50)
            print("✅ Migration Complete!")
            print(f"   Users migrated: {users_count}")
            print(f"   Tokens migrated: {tokens_count}")
            print("="*50)
            
        except Exception as e:
            print(f"\n❌ Migration failed: {e}")
        finally:
            if self.mongo_client:
                self.mongo_client.close()


async def main():
    """Main entry point"""
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    postgres_url = os.getenv("DATABASE_URL", "postgresql://sigl_user:sigl_password@localhost:5432/sigl_db")
    
    runner = MigrationRunner(mongo_uri, postgres_url)
    await runner.run()


if __name__ == "__main__":
    asyncio.run(main())
