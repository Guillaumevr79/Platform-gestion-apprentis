"""
Alembic migration initialization guide
Run this to set up database versioning
"""

import os
import sys
from pathlib import Path

def setup_alembic():
    """
    Initialize Alembic migrations for the project.
    Run from backend directory.
    """
    
    print("🚀 Alembic Migration Setup")
    print("=" * 50)
    
    # Check if alembic directory exists
    alembic_dir = Path("alembic")
    if alembic_dir.exists():
        print("⚠️  Alembic already initialized")
        return
    
    # Initialize alembic
    os.system("alembic init alembic")
    
    print("\n✓ Alembic initialized")
    print("\n📝 Manual steps:")
    print("1. Edit alembic/env.py:")
    print("   - Import SQLAlchemy models: from app.db.sql_models import Base")
    print("   - Set target_metadata = Base.metadata")
    print("   - Configure sqlalchemy.url in alembic.ini")
    print("")
    print("2. Edit alembic.ini:")
    print("   - Set: sqlalchemy.url = driver://user:password@localhost/dbname")
    print("")
    print("3. Create first migration:")
    print("   alembic revision --autogenerate -m 'Initial schema'")
    print("")
    print("4. Apply migration:")
    print("   alembic upgrade head")
    print("")
    print("5. For future changes:")
    print("   - Modify app/db/sql_models.py")
    print("   - Run: alembic revision --autogenerate -m 'Description'")
    print("   - Review migration file in alembic/versions/")
    print("   - Run: alembic upgrade head")


if __name__ == "__main__":
    setup_alembic()
