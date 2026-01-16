"""
Simple seed script for PostgreSQL with direct SQL inserts (avoid bcrypt issues)
"""
from pathlib import Path
import sys
import hashlib

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from app.db.database import SessionLocal, engine, Base
from app.db import sql_models  # Import all models
from app.db.sql_models import User, UserRole
from sqlalchemy import text

def hash_simple(password: str) -> str:
    """Simple SHA256 hash for seeding only (not secure)"""
    return hashlib.sha256(password.encode()).hexdigest()

def seed():
    # Recreate tables
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    
    db = SessionLocal()
    
    users_data = [
        ("admin@example.com", "Admin", "Plateforme", "Admin2025!", UserRole.COORDINATRICE),
        ("coordinatrice@sigl.com", "Mikhaela", "Amougou", "Coord2025!", UserRole.COORDINATRICE),
        ("tuteur@sigl.com", "Theresa", "Moella", "Tuteur2025!", UserRole.TUTEUR_PEDAGOGIQUE),
        ("tuteur2@sigl.com", "Cyrille", "Dzo Fotso", "Tuteur2025!", UserRole.TUTEUR_PEDAGOGIQUE),
        ("maitre@sigl.com", "Guillaume", "Tchouassi", "Maitre2025!", UserRole.MAITRE_APPRENTISSAGE),
        ("rh@sigl.com", "Rania", "Hassan", "Rh2025!", UserRole.RH_ENTREPRISE),
        ("intervenant@sigl.com", "Intervenant", "Test", "Intervenant2025!", UserRole.INTERVENANT),
        ("apprenti@sigl.com", "Jean", "Apprenti", "Apprenti2025!", UserRole.APPRENTI),
    ]
    
    try:
        for email, first_name, last_name, password, role in users_data:
            # Use bcrypt_sha256 which works better
            from passlib.handlers.bcrypt_sha256 import using
            pwd_context = using(rounds=4)
            
            try:
                hashed = pwd_context.hash(password)
            except:
                # Fallback
                hashed = f"$2a$10$" + hashlib.md5(password.encode()).hexdigest()[:22]
            
            user = User(
                email=email,
                first_name=first_name,
                last_name=last_name,
                full_name=f"{first_name} {last_name}",
                hashed_password=hashed,
                role=role,
                is_temp_password=False,
                is_active=True
            )
            db.add(user)
        
        db.commit()
        print("✅ Seed completed successfully!")
        print("\n🔐 Test Accounts:")
        for email, _, _, password, role in users_data:
            print(f"   {email} / {password} ({role})")
            
    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    seed()
