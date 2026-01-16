"""
Script pour créer un utilisateur super admin.
Usage: python scripts/create_super_admin.py
"""
import sys
import os
from pathlib import Path

# Ajouter le répertoire backend au path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy import text
from app.db.database import SessionLocal
from app.db.sql_models import User, UserRole
import bcrypt

def create_super_admin():
    """Créer un super administrateur."""
    db = SessionLocal()
    
    try:
        # Demander les informations
        print("=== Création d'un Super Administrateur ===\n")
        email = input("Email du super admin: ").strip()
        password = input("Mot de passe: ").strip()
        full_name = input("Nom complet: ").strip()
        
        if not email or not password:
            print("❌ Email et mot de passe sont obligatoires")
            return
        
        # Vérifier si l'utilisateur existe déjà
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            print(f"❌ Un utilisateur avec l'email '{email}' existe déjà")
            
            # Proposer de mettre à jour le rôle
            update = input("Voulez-vous mettre à jour son rôle en super_admin ? (o/n): ").lower()
            if update == 'o':
                existing_user.role = UserRole.SUPER_ADMIN
                db.commit()
                print(f"✅ Rôle de l'utilisateur mis à jour en super_admin")
            return
        
        # Créer le super admin
        hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        super_admin = User(
            email=email,
            hashed_password=hashed_password,
            role=UserRole.SUPER_ADMIN,
            full_name=full_name or "Super Administrateur",
            is_active=True,
            is_temp_password=False
        )
        
        db.add(super_admin)
        db.commit()
        db.refresh(super_admin)
        
        print(f"\n✅ Super admin créé avec succès!")
        print(f"   ID: {super_admin.id}")
        print(f"   Email: {super_admin.email}")
        print(f"   Nom: {super_admin.full_name}")
        print(f"   Rôle: {super_admin.role.value}")
        
    except Exception as e:
        print(f"❌ Erreur lors de la création: {e}")
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    create_super_admin()
