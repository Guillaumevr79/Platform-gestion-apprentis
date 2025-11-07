"""Utility script to insert a single admin user for manual testing.

Usage:
    uv run python scripts/create_admin.py --email admin@sigl.local --password admin123

The script hashes the password with the same settings as the FastAPI app
and stores the user in the configured Mongo database.
"""

import argparse
import asyncio
from getpass import getpass

from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import settings
from app.core.security import get_password_hash


async def insert_admin(email: str, password: str, full_name: str | None, role: str) -> None:
    client = AsyncIOMotorClient(settings.mongo_uri)
    db = client.get_default_database()
    users = db["users"]

    existing = await users.find_one({"email": email})
    if existing:
        print(f"Un utilisateur avec l'email {email} existe déjà (id={existing['_id']}).")
        client.close()
        return

    payload = {
        "email": email,
        "full_name": full_name,
        "role": role,
        "hashed_password": get_password_hash(password),
    }
    result = await users.insert_one(payload)
    client.close()

    print(f"Utilisateur {email} créé avec succès (id={result.inserted_id}).")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Créer un administrateur pour les tests.")
    parser.add_argument("--email", required=True, help="Email de connexion")
    parser.add_argument("--password", help="Mot de passe (sinon demande sécurisé)")
    parser.add_argument("--full-name", dest="full_name", help="Nom complet à afficher", default=None)
    parser.add_argument("--role", choices=["admin", "manager", "learner"], default="admin")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    password = args.password or getpass("Mot de passe: ")
    asyncio.run(insert_admin(args.email, password, args.full_name, args.role))


if __name__ == "__main__":
    main()
