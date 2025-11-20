"""Utility script to create an admin user for manual testing with PostgreSQL.

Usage:
    python scripts/create_admin.py --email admin@sigl.local --password admin123

The script hashes the password with the same settings as the FastAPI app
and stores the user in the configured PostgreSQL database.
"""

import argparse
import sys
import secrets
import string
from getpass import getpass

# Add parent directory to path to import app modules
sys.path.insert(0, '/app')

from app.core.config import settings
from app.core.security import get_password_hash
from app.db.database import SessionLocal, init_db
from app.repositories.sql_repositories import UserRepository
from app.db.sql_models import UserRole
from app.utils.mailer import send_credentials_email


def _generate_temp_password(length: int = 12) -> str:
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))


def create_admin(email: str, password: str | None, full_name: str | None, role: str) -> None:
    """Create an admin user in PostgreSQL"""
    # Initialize database
    init_db()
    
    # Create session
    db = SessionLocal()
    
    try:
        user_repository = UserRepository(db)
        
        # Check if user exists
        existing = user_repository.get_by_email(email)
        if existing:
            print(f"Un utilisateur avec l'email {email} existe déjà (id={existing.id}).")
            return

        # Convert role string to UserRole enum
        try:
            user_role = UserRole(role) if role != "admin" else UserRole.COORDINATRICE
        except ValueError:
            print(f"Rôle invalide: {role}. Rôles valides: {[r.value for r in UserRole]}")
            return

        # If no password provided, generate a temporary one and mark the user
        temp_generated = False
        if not password:
            password = _generate_temp_password()
            temp_generated = True

        # Create user
        new_user = user_repository.create(
            email=email,
            first_name=full_name.split()[0] if full_name else "Admin",
            last_name=" ".join(full_name.split()[1:]) if full_name and len(full_name.split()) > 1 else "",
            role=user_role,
            hashed_password=get_password_hash(password),
            is_temp_password=temp_generated,
        )

        print(f"✅ Utilisateur {email} créé avec succès!")
        print(f"   ID: {new_user.id}")
        print(f"   Rôle: {new_user.role.value}")
        print(f"   Créé le: {new_user.created_at}")
        if temp_generated:
            print("")
            # Try to send credentials by email; if SMTP is disabled we'll print the password
            sent = send_credentials_email(new_user.email, f"{new_user.first_name} {new_user.last_name}", password)
            if sent:
                print("")
                print("✉️ Email envoyé avec les informations de connexion.")
            else:
                print("")
                print("⚠️ Mot de passe temporaire généré :")
                print(f"   {password}")
                print("Veuillez transmettre ce mot de passe à l'utilisateur et l'inviter à le changer lors de sa première connexion.")
        
    finally:
        db.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Créer un administrateur pour les tests.")
    parser.add_argument("--email", required=True, help="Email de connexion")
    parser.add_argument("--password", help="Mot de passe (sinon demande sécurisé)")
    parser.add_argument("--full-name", dest="full_name", help="Nom complet à afficher", default=None)
    parser.add_argument("--role", choices=["coordinatrice", "tuteur_pedagogique", "maitre_apprentissage", "intervenant", "rh_entreprise", "apprenti"], default="coordinatrice")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    password = args.password or getpass("Mot de passe: ")
    create_admin(args.email, password, args.full_name, args.role)


if __name__ == "__main__":
    main()
