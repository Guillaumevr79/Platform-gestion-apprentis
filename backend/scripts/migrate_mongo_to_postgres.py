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
import sys

# Add parent directory to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.db.sql_models import UserRole
from app.core.security import get_password_hash
from app.db.database import init_db, SessionLocal
from app.repositories.sql_repositories import UserRepository, RevokedTokenRepository
import secrets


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
        # Ensure DB schema exists via application's init_db helper
        init_db()
        self.SessionLocal = SessionLocal
        print("✓ Connected to PostgreSQL (init_db executed)")

    async def migrate_users(self):
        """Migrate users from MongoDB to PostgreSQL"""
        mongo_users_collection = self.mongo_db["users"]

        # Ensure PostgreSQL tables exist and get a session
        init_db()
        postgres_session = self.SessionLocal()
        user_repo = UserRepository(postgres_session)

        try:
            mongo_users = await mongo_users_collection.find().to_list(length=None)

            if not mongo_users:
                print("⚠ No users found in MongoDB")
                return 0

            print(f"\n📦 Found {len(mongo_users)} users in MongoDB")

            migrated = 0
            for mongo_user in mongo_users:
                try:
                    email = mongo_user.get("email")
                    if not email:
                        print("⚠ Skipping user with no email")
                        continue

                    # Skip if already exists in Postgres
                    if user_repo.get_by_email(email):
                        print(f"→ user {email} already exists in Postgres, skipping")
                        continue

                    # Role mapping (handle legacy 'admin')
                    role_str = mongo_user.get("role") or mongo_user.get("role_name") or "apprenti"
                    try:
                        role = UserRole(role_str)
                    except ValueError:
                        if role_str == "admin":
                            role = UserRole.COORDINATRICE
                        else:
                            role = UserRole.APPRENTI

                    # Name splitting: prefer explicit first/last, fallback to full_name
                    first_name = mongo_user.get("first_name") or ""
                    last_name = mongo_user.get("last_name") or ""
                    if not first_name and not last_name:
                        full = (mongo_user.get("full_name") or "").strip()
                        if full:
                            parts = full.split()
                            first_name = parts[0]
                            last_name = " ".join(parts[1:]) if len(parts) > 1 else ""

                    # Password: prefer existing hashed_password, otherwise generate a temp password
                    hashed_password = mongo_user.get("hashed_password")
                    is_temp = False
                    if not hashed_password:
                        temp_pw = secrets.token_urlsafe(12)
                        hashed_password = get_password_hash(temp_pw)
                        is_temp = True

                    # Create user via SQL repository
                    user_repo.create(
                        email=email,
                        first_name=first_name,
                        last_name=last_name,
                        role=role,
                        hashed_password=hashed_password,
                        is_temp_password=is_temp,
                    )

                    migrated += 1

                except Exception as e:
                    print(f"❌ Error migrating user {mongo_user.get('email')}: {e}")
                    postgres_session.rollback()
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
        revoked_repo = RevokedTokenRepository(postgres_session)

        try:
            mongo_tokens = await mongo_tokens_collection.find().to_list(length=None)

            if not mongo_tokens:
                print("⚠ No revoked tokens found in MongoDB")
                return 0

            print(f"\n📦 Found {len(mongo_tokens)} revoked tokens in MongoDB")

            migrated = 0
            for mongo_token in mongo_tokens:
                try:
                    token_jti = mongo_token.get("token") or mongo_token.get("token_jti")
                    expires_at = mongo_token.get("expires_at", datetime.utcnow())

                    if not token_jti:
                        print("⚠ Skipping token without value")
                        continue

                    revoked_repo.add(token_jti, mongo_token.get("user_id"), expires_at)
                    migrated += 1

                except Exception as e:
                    print(f"❌ Error migrating token: {e}")
                    postgres_session.rollback()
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
