"""
Database integration module for SIGL
Supports both MongoDB (legacy) and PostgreSQL (new)
"""
import os
from typing import Tuple, Optional
from enum import Enum


class DatabaseType(Enum):
    MONGODB = "mongodb"
    POSTGRESQL = "postgresql"


def get_database_type() -> DatabaseType:
    """
    Determine which database backend to use based on environment variable.
    Default: PostgreSQL (new setup)
    """
    db_type = os.getenv("DATABASE_TYPE", "postgresql").lower()
    
    if db_type == "mongodb":
        return DatabaseType.MONGODB
    elif db_type == "postgresql":
        return DatabaseType.POSTGRESQL
    else:
        raise ValueError(f"Unknown DATABASE_TYPE: {db_type}")


async def initialize_db_layer() -> Tuple[object, object, object, object]:
    """
    Initialize the appropriate database layer.
    Returns: (auth_service, user_service, relation_service, db_client_or_engine)
    """
    db_type = get_database_type()
    
    if db_type == DatabaseType.MONGODB:
        return await _initialize_mongodb()
    else:
        return await _initialize_postgresql()


async def _initialize_mongodb() -> Tuple:
    """Initialize MongoDB layer (legacy)"""
    from app.db.mongo import connect
    # Use legacy_mongo package for the original Motor-based repositories
    from legacy_mongo.app.repositories.revoked_token_repository import RevokedTokenRepository
    from legacy_mongo.app.repositories.user_repository import UserRepository
    from legacy_mongo.app.repositories.relation_repository import UserRelationRepository
    from app.services.auth_service import AuthService
    from app.services.user_service import UserService
    from app.services.relation_service import RelationService
    
    client, db = await connect()
    user_repository = UserRepository(db)
    relation_repository = UserRelationRepository(db)
    revoked_token_repository = RevokedTokenRepository(db)
    
    # Initialize indexes
    await user_repository.init_indexes()
    await relation_repository.init_indexes()
    await revoked_token_repository.init_indexes()
    
    # Initialize services
    auth_service = AuthService(user_repository, revoked_token_repository)
    user_service = UserService(user_repository, relation_repository)
    relation_service = RelationService(user_repository, relation_repository)
    
    return auth_service, user_service, relation_service, (client, db)


async def _initialize_postgresql() -> Tuple:
    """Initialize PostgreSQL layer (new)"""
    from app.db.database import init_db, SessionLocal
    from app.repositories.sql_repositories import UserRepository, RevokedTokenRepository
    from app.services.auth_service import AuthService
    from app.services.user_service import UserService
    from app.services.relation_service import RelationService
    
    # Initialize database (create tables if not exist)
    init_db()
    
    # Create session
    db = SessionLocal()
    
    user_repository = UserRepository(db)
    revoked_token_repository = RevokedTokenRepository(db)
    
    # Initialize services
    auth_service = AuthService(user_repository, revoked_token_repository)
    user_service = UserService(user_repository, None)  # RelationRepository will be SQL-based soon
    relation_service = None  # Will implement SQL-based relation service
    
    return auth_service, user_service, relation_service, db


def cleanup_db_layer(db_client_or_engine):
    """
    Cleanup database connection/engine
    """
    db_type = get_database_type()
    
    if db_type == DatabaseType.MONGODB:
        from app.db.mongo import disconnect
        client, _ = db_client_or_engine
        disconnect(client)
    else:
        # SQLAlchemy session cleanup
        if hasattr(db_client_or_engine, 'close'):
            db_client_or_engine.close()
