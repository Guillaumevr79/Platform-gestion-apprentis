"""
Remplit la base PostgreSQL avec un jeu de données commun pour l'équipe.

Utilisation depuis l'hôte :
    docker-compose exec backend python scripts/seed_shared_db.py
Le script purge les tables métiers puis recrée des données de démo cohérentes
(utilisateurs, relations, journaux, livrables, compétences, calendrier).
"""
from datetime import datetime, timedelta
from pathlib import Path
import sys

# Garantit que le package app/ est dans le PYTHONPATH lors de l'exécution depuis scripts/
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from sqlalchemy import text

from app.core.config import settings
from app.core.security import get_password_hash
from app.db.database import SessionLocal
from app.db.sql_models import (
    apprenti_responsable_table,
    Comment,
    CompetenceEvaluation,
    CompetenceGrid,
    CompetenceTemplate,
    Deliverable,
    Entreprise,
    JournalDeFormation,
    Promotion,
    SchoolCalendar,
    User,
    UserRole,
)


def ensure_enum_admin(db):
    """Ajoute la valeur 'admin' au type enum userrole si elle n'existe pas."""
    db.execute(
        text(
            """
            DO $do$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_type t
                    JOIN pg_enum e ON t.oid = e.enumtypid
                    WHERE t.typname = 'userrole' AND e.enumlabel = 'ADMIN'
                ) THEN
                    ALTER TYPE userrole ADD VALUE 'ADMIN';
                END IF;
            END
            $do$;
            """
        )
    )


def reset_data(db):
    """Supprime les données métier dans un ordre sûr."""
    db.query(Comment).delete()
    db.query(Deliverable).delete()
    db.query(JournalDeFormation).delete()
    db.query(CompetenceEvaluation).delete()
    db.query(CompetenceTemplate).delete()
    db.query(CompetenceGrid).delete()
    db.query(SchoolCalendar).delete()
    db.query(Promotion).delete()
    db.query(Entreprise).delete()
    # Relations N-N via table d'association
    db.execute(apprenti_responsable_table.delete())
    # Garder les utilisateurs existants seulement si on veut une purge totale ?
    db.query(User).delete()
    db.flush()


def seed_shared_dataset():
    db = SessionLocal()
    try:
        ensure_enum_admin(db)
        db.commit()  # commit the enum alteration before using the new value
        reset_data(db)

        # --- Utilisateurs (mots de passe déterministes) ---
        admin_email = settings.admin_email or "admin@example.com"
        admin_password = settings.admin_password or "Admin2025sig1!"
        platform_admin = User(
            email=admin_email,
            first_name="Admin",
            last_name="Plateforme",
            role=UserRole.ADMIN,
            hashed_password=get_password_hash(admin_password),
            is_temp_password=False,
        )
        coordinatrice = User(
            email="coordinatrice@sigl.test",
            first_name="Claire",
            last_name="Dubois",
            role=UserRole.COORDINATRICE,
            hashed_password=get_password_hash("Coord2025!"),
            is_temp_password=False,
        )
        tuteur = User(
            email="tuteur@sigl.test",
            first_name="Theresa",
            last_name="Moella",
            role=UserRole.TUTEUR_PEDAGOGIQUE,
            hashed_password=get_password_hash("Tuteur2025!"),
            is_temp_password=False,
        )
        tuteur2 = User(
            email="tuteur2@sigl.test",
            first_name="Lucas",
            last_name="Bernard",
            role=UserRole.TUTEUR_PEDAGOGIQUE,
            hashed_password=get_password_hash("Tuteur2025!"),
            is_temp_password=False,
        )
        maitre = User(
            email="maitre@sigl.test",
            first_name="Mikhaela",
            last_name="Amougou",
            role=UserRole.MAITRE_APPRENTISSAGE,
            hashed_password=get_password_hash("Maitre2025!"),
            is_temp_password=False,
        )
        rh = User(
            email="rh@sigl.test",
            first_name="Rania",
            last_name="Hassan",
            role=UserRole.RH_ENTREPRISE,
            hashed_password=get_password_hash("Rh2025!"),
            is_temp_password=False,
        )
        intervenant = User(
            email="intervenant@sigl.test",
            first_name="Nina",
            last_name="Papin",
            role=UserRole.INTERVENANT,
            hashed_password=get_password_hash("Intervenant2025!"),
            is_temp_password=False,
        )
        apprenti = User(
            email="apprenti@sigl.test",
            first_name="Alex",
            last_name="Durand",
            role=UserRole.APPRENTI,
            hashed_password=get_password_hash("Apprenti2025!"),
            is_temp_password=True,
        )
        apprenti2 = User(
            email="lea.moreau@sigl.test",
            first_name="Lea",
            last_name="Moreau",
            role=UserRole.APPRENTI,
            hashed_password=get_password_hash("Apprenti2025!"),
            is_temp_password=True,
        )
        db.add_all([platform_admin, coordinatrice, tuteur, tuteur2, maitre, rh, intervenant, apprenti, apprenti2])
        db.flush()

        # --- Relations ---
        db.execute(
            apprenti_responsable_table.insert(),
            [
                {"apprenti_id": apprenti.id, "responsable_id": tuteur.id, "relation_type": "tuteur"},
                {"apprenti_id": apprenti.id, "responsable_id": maitre.id, "relation_type": "maitre"},
                {"apprenti_id": apprenti.id, "responsable_id": rh.id, "relation_type": "rh"},
                {"apprenti_id": apprenti2.id, "responsable_id": tuteur2.id, "relation_type": "tuteur"},
                {"apprenti_id": apprenti2.id, "responsable_id": rh.id, "relation_type": "rh"},
            ],
        )

        # --- Promotion ---
        promo_2025 = Promotion(name="Cohorte SIGL 2025", year=2025, description="Promo de démonstration partagée")
        db.add(promo_2025)

        # --- Entreprises (pour donner du contexte RH/MA) ---
        entreprises = [
            Entreprise(name="TechNova", address="12 rue des Lilas, Paris", phone="+33123456789", email="contact@technova.test"),
            Entreprise(name="DataForge", address="5 avenue du Parc, Lyon", phone="+33498765432", email="hr@dataforge.test"),
        ]
        db.add_all(entreprises)

        # --- Journaux de formation ---
        now = datetime.utcnow()
        journals = [
            JournalDeFormation(
                apprenti_id=apprenti.id,
                date=now - timedelta(days=7),
                description="Découverte de FastAPI et création des endpoints d'authentification.",
                hours=7,
                status="validated",
            ),
            JournalDeFormation(
                apprenti_id=apprenti.id,
                date=now - timedelta(days=3),
                description="Mise en place de PostgreSQL et migrations Alembic.",
                hours=8,
                status="submitted",
            ),
            JournalDeFormation(
                apprenti_id=apprenti.id,
                date=now - timedelta(days=1),
                description="Refactoring frontend et intégration des API protégées.",
                hours=6,
                status="draft",
            ),
            JournalDeFormation(
                apprenti_id=apprenti2.id,
                date=now - timedelta(days=6),
                description="Onboarding projet frontend, mise en place des maquettes Figma.",
                hours=6,
                status="validated",
            ),
            JournalDeFormation(
                apprenti_id=apprenti2.id,
                date=now - timedelta(days=2),
                description="Implémentation des composants de navigation et des tests Cypress.",
                hours=7,
                status="submitted",
            ),
        ]
        db.add_all(journals)
        db.flush()

        # --- Livrables ---
        deliverables = [
            Deliverable(
                apprenti_id=apprenti.id,
                title="Spec API",
                description="Spécification OpenAPI revue par le tuteur.",
                status="reviewed",
                file_name="spec-api.pdf",
                file_type="pdf",
                submitted_date=now - timedelta(days=4),
                reviewed_date=now - timedelta(days=2),
            ),
            Deliverable(
                apprenti_id=apprenti.id,
                title="Plan de tests",
                description="Plan de tests fonctionnels sur les user stories MA.",
                status="submitted",
                file_name="plan-tests.docx",
                file_type="docx",
                submitted_date=now - timedelta(days=1),
            ),
            Deliverable(
                apprenti_id=apprenti2.id,
                title="Maquettes haute fidélité",
                description="Screens desktop/mobile validés par l'intervenant UX.",
                status="approved",
                file_name="maquettes-hifi.fig",
                file_type="fig",
                submitted_date=now - timedelta(days=5),
                reviewed_date=now - timedelta(days=3),
            ),
            Deliverable(
                apprenti_id=apprenti2.id,
                title="Cahier de tests",
                description="Jeux de tests pour les parcours candidat / entreprise",
                status="reviewed",
                file_name="tests-parcours.xlsx",
                file_type="xlsx",
                submitted_date=now - timedelta(days=2),
                reviewed_date=now - timedelta(days=1),
            ),
        ]
        db.add_all(deliverables)
        db.flush()

        # --- Commentaires ---
        comments = [
            Comment(
                author_id=tuteur.id,
                content="Bonne couverture de cas, pense à ajouter les erreurs 401/403.",
                deliverable_id=deliverables[0].id,
            ),
            Comment(
                author_id=maitre.id,
                content="Attention aux dates, on doit aligner avec le calendrier école.",
                journal_id=journals[1].id,
            ),
            Comment(
                author_id=tuteur2.id,
                content="UI propre, pense à documenter les composants partagés.",
                deliverable_id=deliverables[2].id,
            ),
            Comment(
                author_id=intervenant.id,
                content="Mettre à jour la grille de compétences après la démo client.",
                journal_id=journals[3].id,
            ),
        ]
        db.add_all(comments)

        # --- Compétences (template + évaluation) ---
        templates = [
            CompetenceTemplate(
                name="API REST sécurisée",
                category="Backend",
                description="Concevoir et sécuriser des endpoints REST avec FastAPI.",
                display_order=1,
                semester="S2",
                created_by=coordinatrice.id,
            ),
            CompetenceTemplate(
                name="Collaboration agile",
                category="Méthodologie",
                description="Travailler en équipe avec un backlog priorisé.",
                display_order=2,
                semester="S2",
                created_by=coordinatrice.id,
            ),
            CompetenceTemplate(
                name="Expérience utilisateur",
                category="UX/UI",
                description="Concevoir des parcours simples avec retours utilisateurs.",
                display_order=3,
                semester="S2",
                created_by=intervenant.id,
            ),
        ]
        db.add_all(templates)
        db.flush()

        evaluations = [
            CompetenceEvaluation(
                competence_template_id=templates[0].id,
                apprenti_id=apprenti.id,
                evaluator_id=tuteur.id,
                rating=4,
                semester="S2",
                comments="Bonne compréhension de la sécurité JWT.",
            ),
            CompetenceEvaluation(
                competence_template_id=templates[1].id,
                apprenti_id=apprenti.id,
                evaluator_id=rh.id,
                rating=3,
                semester="S2",
                comments="Peut encore améliorer la communication proactive.",
            ),
            CompetenceEvaluation(
                competence_template_id=templates[2].id,
                apprenti_id=apprenti2.id,
                evaluator_id=intervenant.id,
                rating=4,
                semester="S2",
                comments="Parcours mobiles clairs, poursuivre sur l'accessibilité.",
            ),
            CompetenceEvaluation(
                competence_template_id=templates[1].id,
                apprenti_id=apprenti2.id,
                evaluator_id=tuteur2.id,
                rating=5,
                semester="S2",
                comments="Excellent esprit d'équipe, très bonne communication.",
            ),
        ]
        db.add_all(evaluations)

        # Ancienne grille pour compatibilité
        db.add(
            CompetenceGrid(
                apprenti_id=apprenti.id,
                evaluator_id=tuteur.id,
                competence_name="Développement backend",
                competence_category="Technique",
                level=3,
                max_level=5,
                comments="Base solide, à renforcer sur la partie tests.",
            )
        )
        db.add(
            CompetenceGrid(
                apprenti_id=apprenti2.id,
                evaluator_id=tuteur2.id,
                competence_name="Design system",
                competence_category="UX/UI",
                level=4,
                max_level=5,
                comments="Bons réflexes sur la cohérence visuelle.",
            )
        )

        # --- Calendrier école ---
        calendar_entries = [
            SchoolCalendar(
                title="Soutenance intermédiaire",
                description="Présentation des user stories MA.",
                event_type="examen",
                start_date=now + timedelta(days=5),
                end_date=now + timedelta(days=5),
                apprenti_id=apprenti.id,
                promotion_id=promo_2025.id,
                location="Salle A204",
            ),
            SchoolCalendar(
                title="Semaine de cours DevOps",
                description="CI/CD, conteneurisation, observabilité.",
                event_type="course",
                start_date=now + timedelta(days=12),
                end_date=now + timedelta(days=16),
                promotion_id=promo_2025.id,
                is_all_day=True,
            ),
            SchoolCalendar(
                title="Sprint review Frontend",
                description="Démo des écrans candidat / manager.",
                event_type="course",
                start_date=now + timedelta(days=8),
                end_date=now + timedelta(days=8),
                apprenti_id=apprenti2.id,
                promotion_id=promo_2025.id,
                location="Visio Teams",
            ),
        ]
        db.add_all(calendar_entries)

        db.commit()
        print("✅ Jeu de données commun installé.")
        print("   Comptes :")
        print(f"     - {admin_email} / {admin_password} (admin plateforme)")
        print("     - coordinatrice@sigl.test / Coord2025! (coordinatrice)")
        print("     - tuteur@sigl.test / Tuteur2025!")
        print("     - tuteur2@sigl.test / Tuteur2025!")
        print("     - maitre@sigl.test / Maitre2025!")
        print("     - rh@sigl.test / Rh2025!")
        print("     - intervenant@sigl.test / Intervenant2025!")
        print("     - apprenti@sigl.test / Apprenti2025! (mot de passe temporaire)")
        print("     - lea.moreau@sigl.test / Apprenti2025! (mot de passe temporaire)")
    except Exception as exc:
        db.rollback()
        print(f"❌ Erreur lors du seed : {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_shared_dataset()
