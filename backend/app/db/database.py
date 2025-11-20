"""
SQLAlchemy database configuration for PostgreSQL
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.ext.declarative import declarative_base
from contextlib import contextmanager
from typing import Generator
import os

# Database URL from environment or default
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://sigl_user:sigl_password@localhost:5432/sigl_db"
)

# Create engine with connection pooling
engine = create_engine(
    DATABASE_URL,
    echo=os.getenv("SQL_ECHO", "false").lower() == "true",  # Set to true for SQL query logging
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,  # Verify connections before using
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    Dependency injection for database session.
    Usage in FastAPI:
        @app.get("/users")
        def get_users(db: Session = Depends(get_db)):
            return db.query(User).all()
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def get_db_session() -> Generator[Session, None, None]:
    """
    Context manager for database sessions outside of FastAPI routes.
    Usage:
        with get_db_session() as db:
            users = db.query(User).all()
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Initialize database (create all tables).
    Call once at startup.
    """
    from app.db.sql_models import Base
    Base.metadata.create_all(bind=engine)
    
    # Add profile fields if they don't exist
    migrate_profile_fields()


def migrate_profile_fields():
    """
    Add profile fields to users table if they don't exist.
    This is a simple migration without Alembic.
    """
    from sqlalchemy import inspect, text
    
    # Get table inspector
    inspector = inspect(engine)
    columns = [col['name'] for col in inspector.get_columns('users')]
    
    # List of columns to add
    columns_to_add = [
        ('civility', "VARCHAR(10)"),
        ('birthDate', "VARCHAR(50)"),
        ('nationality', "VARCHAR(100)"),
        ('address', "VARCHAR(500)"),
        ('city', "VARCHAR(100)"),
        ('postalCode', "VARCHAR(10)"),
        ('socialSecurityNumber', "VARCHAR(50)"),
    ]
    
    # Add missing columns
    db = SessionLocal()
    try:
        for col_name, col_type in columns_to_add:
            if col_name not in columns:
                print(f"Adding column {col_name} to users table...")
                alter_query = f'ALTER TABLE users ADD COLUMN "{col_name}" {col_type};'
                db.execute(text(alter_query))
        db.commit()
        print("Profile fields migration completed.")
    except Exception as e:
        print(f"Migration error: {e}")
        db.rollback()
    finally:
        db.close()


def drop_db():
    """
    Drop all tables (for testing/development).
    WARNING: This deletes all data!
    """
    from app.db.sql_models import Base
    Base.metadata.drop_all(bind=engine)
