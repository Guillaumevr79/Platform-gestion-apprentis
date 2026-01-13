#!/usr/bin/env python3
"""
Script pour initialiser les données ESEO:
- 1 établissement ESEO
- 7 utilisateurs tous liés à ESEO
- 1 promotion EA1 2024-2025
- 2 journaux de formation liés à ESEO
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.database import SessionLocal, engine
from app.db.sql_models import User, UserRole, Etablissement, Promotion, JournalTemplate
from app.core.security import get_password_hash
from datetime import datetime, timedelta

def seed():
    db = SessionLocal()
    try:
        # 1. Créer ESEO
        eseo = db.query(Etablissement).filter(Etablissement.name == "ESEO").first()
        if not eseo:
            eseo = Etablissement(
                name="ESEO",
                address="4 Rue Biot",
                city="Angers",
                postal_code="49000",
                phone="+33 2 41 73 58 00",
                email="contact@eseo.fr",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(eseo)
            db.commit()
            db.refresh(eseo)
        print(f"✅ ESEO (id={eseo.id})")

        # 2. Créer les 7 utilisateurs
        test_users = [
            ("admin@example.com", "Admin", "User", UserRole.SUPER_ADMIN),
            ("coordinatrice@example.com", "Coordinatrice", "Test", UserRole.COORDINATRICE),
            ("apprenti1@example.com", "Apprenti", "Un", UserRole.APPRENTI),
            ("apprenti2@example.com", "Apprenti", "Deux", UserRole.APPRENTI),
            ("tuteur@example.com", "Tuteur", "Pedagogique", UserRole.TUTEUR_PEDAGOGIQUE),
            ("maitre@example.com", "Maitre", "Apprentissage", UserRole.MAITRE_APPRENTISSAGE),
            ("intervenant@example.com", "Intervenant", "Test", UserRole.INTERVENANT),
        ]

        for email, first_name, last_name, role in test_users:
            existing = db.query(User).filter(User.email == email).first()
            if not existing:
                user = User(
                    email=email,
                    first_name=first_name,
                    last_name=last_name,
                    full_name=f"{first_name} {last_name}",
                    hashed_password=get_password_hash("password123"),
                    role=role,
                    is_temp_password=False,
                    is_active=True,
                    etablissement_id=eseo.id,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                db.add(user)
            db.commit()
        print("✅ 7 utilisateurs liés à ESEO")

        # 3. Créer une promotion
        promo = db.query(Promotion).filter(Promotion.name == "EA1 2024-2025").first()
        if not promo:
            promo = Promotion(
                etablissement_id=eseo.id,
                name="EA1 2024-2025",
                year=2024,
                description="Première année d'études",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(promo)
            db.commit()
            db.refresh(promo)
        print(f"✅ Promotion EA1 (id={promo.id})")

        # 4. Créer 2 journaux de formation
        journals = [
            ("Journal Ea1 - Semestre 1", "Documentez vos activités du semestre 1", "Ea1", datetime.utcnow() + timedelta(days=120)),
            ("Journal Ea1 - Semestre 2", "Documentez vos activités du semestre 2", "Ea1", datetime.utcnow() + timedelta(days=240)),
        ]

        for title, desc, level, deadline in journals:
            existing = db.query(JournalTemplate).filter(JournalTemplate.title == title).first()
            if not existing:
                journal = JournalTemplate(
                    promotion_id=promo.id,
                    etablissement_id=eseo.id,
                    title=title,
                    description=desc,
                    school_level=level,
                    deadline=deadline,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                db.add(journal)
            db.commit()
        print("✅ 2 journaux de formation liés à ESEO")

        print("\n✅✅✅ Toutes les données ESEO sont créées !")

    finally:
        db.close()

if __name__ == "__main__":
    seed()
