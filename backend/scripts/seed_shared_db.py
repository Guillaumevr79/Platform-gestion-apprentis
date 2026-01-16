"""
Seed the PostgreSQL database with a shared demo dataset for the whole team.

All emails end with .com so everyone can log in with the same credentials.

Usage (from repo root):
    docker-compose exec backend python scripts/seed_shared_db.py
"""
from datetime import datetime, timedelta
from pathlib import Path
import sys

from sqlalchemy import text

# Ensure "app" is on the Python path when executed from the scripts/ folder
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from app.core.config import settings  # noqa: E402
from app.core.security import get_password_hash  # noqa: E402
from app.db.database import SessionLocal  # noqa: E402
from app.db.sql_models import (  # noqa: E402
    apprenti_responsable_table,
    Comment,
    CompetenceEvaluation,
    CompetenceGrid,
    CompetenceTemplate,
    Deliverable,
    Entreprise,
    JournalDeFormation,
    NoteMensuelle,
    Promotion,
    Rapport,
    RevokedToken,
    SchoolCalendar,
    User,
    UserRole,
)


def reset_database(db):
    """
    Truncate main business tables so IDs are deterministic for everyone.
    CASCADE wipes dependent rows and RESTART IDENTITY resets sequences.
    """
    # Terminate other sessions on this database to avoid lock timeouts while seeding
    db.execute(
        text(
            """
            SELECT pg_terminate_backend(pid)
            FROM pg_stat_activity
            WHERE datname = current_database() AND pid <> pg_backend_pid();
            """
        )
    )
    db.commit()

    # Avoid infinite waiting if another session locks a table
    db.execute(text("SET LOCAL lock_timeout = '5s'"))
    db.execute(text("SET LOCAL statement_timeout = '20s'"))
    tables = [
        "comments",
        "deliverables",
        "journals_formation",
        "competence_evaluations",
        "competence_templates",
        "competence_grids",
        "school_calendar",
        "rapports",
        "notes_mensuelles",
        "apprenti_responsable",
        "revoked_tokens",
        "users",
        "promotions",
        "entreprises",
    ]
    db.execute(text(f"TRUNCATE TABLE {', '.join(tables)} RESTART IDENTITY CASCADE;"))
    db.commit()


def seed_shared_dataset():
    db = SessionLocal()
    try:
        reset_database(db)

        # --- Users (deterministic passwords) ---
        admin_email = settings.admin_email or "admin@example.com"
        admin_password = settings.admin_password or "Admin2025!"
        print(f"DEBUG: admin_password from settings: {admin_password}")
        print(f"DEBUG: admin_password length: {len(admin_password) if admin_password else 0}")
        users = {
            "admin": User(
                email=admin_email,
                first_name="Admin",
                last_name="Plateforme",
                role=UserRole.COORDINATRICE,
                hashed_password=get_password_hash(admin_password),
                is_temp_password=False,
            ),
            "coordinatrice": User(
                email="coordinatrice@sigl.com",
                first_name="Mikhaela",
                last_name="Amougou",
                role=UserRole.COORDINATRICE,
                hashed_password=get_password_hash("Coord2025!"),
                is_temp_password=False,
            ),
            "tuteur": User(
                email="tuteur@sigl.com",
                first_name="Theresa",
                last_name="Moella",
                role=UserRole.TUTEUR_PEDAGOGIQUE,
                hashed_password=get_password_hash("Tuteur2025!"),
                is_temp_password=False,
            ),
            "tuteur2": User(
                email="tuteur2@sigl.com",
                first_name="Cyrille",
                last_name="Dzo Fotso",
                role=UserRole.TUTEUR_PEDAGOGIQUE,
                hashed_password=get_password_hash("Tuteur2025!"),
                is_temp_password=False,
            ),
            "maitre": User(
                email="maitre@sigl.com",
                first_name="Guillaume",
                last_name="Tchouassi",
                role=UserRole.MAITRE_APPRENTISSAGE,
                hashed_password=get_password_hash("Maitre2025!"),
                is_temp_password=False,
            ),
            "rh": User(
                email="rh@sigl.com",
                first_name="Rania",
                last_name="Hassan",
                role=UserRole.RH_ENTREPRISE,
                hashed_password=get_password_hash("Rh2025!"),
                is_temp_password=False,
            ),
            "intervenant": User(
                email="intervenant@sigl.com",
                first_name="Nina",
                last_name="Papin",
                role=UserRole.INTERVENANT,
                hashed_password=get_password_hash("Intervenant2025!"),
                is_temp_password=False,
            ),
            "apprenti1": User(
                email="alex.durand@sigl.com",
                first_name="Alex",
                last_name="Durand",
                role=UserRole.APPRENTI,
                hashed_password=get_password_hash("Apprenti2025!"),
                is_temp_password=True,
            ),
            "apprenti2": User(
                email="lea.moreau@sigl.com",
                first_name="Lea",
                last_name="Moreau",
                role=UserRole.APPRENTI,
                hashed_password=get_password_hash("Apprenti2025!"),
                is_temp_password=True,
            ),
        }
        db.add_all(users.values())
        db.flush()  # get IDs for relations

        # --- Relations apprenti <-> responsables ---
        db.execute(
            apprenti_responsable_table.insert(),
            [
                {"apprenti_id": users["apprenti1"].id, "responsable_id": users["tuteur"].id, "relation_type": "tuteur"},
                {"apprenti_id": users["apprenti1"].id, "responsable_id": users["maitre"].id, "relation_type": "maitre"},
                {"apprenti_id": users["apprenti1"].id, "responsable_id": users["rh"].id, "relation_type": "rh"},
                {"apprenti_id": users["apprenti2"].id, "responsable_id": users["tuteur2"].id, "relation_type": "tuteur"},
                {"apprenti_id": users["apprenti2"].id, "responsable_id": users["maitre"].id, "relation_type": "maitre"},
                {"apprenti_id": users["apprenti2"].id, "responsable_id": users["rh"].id, "relation_type": "rh"},
            ],
        )

        # --- Promotion & entreprises ---
        promo = Promotion(name="Cohorte SIGL 2025", year=2025, description="Dataset partage equipe")
        entreprises = [
            Entreprise(name="TechNova", address="12 rue des Lilas, Paris", phone="+33123456789", email="contact@technova.com"),
            Entreprise(name="DataForge", address="5 avenue du Parc, Lyon", phone="+33498765432", email="hr@dataforge.com"),
        ]
        db.add(promo)
        db.add_all(entreprises)
        db.flush()

        # --- Journaux de formation ---
        now = datetime.utcnow()
        journals = [
            JournalDeFormation(
                apprenti_id=users["apprenti1"].id,
                date=now - timedelta(days=7),
                description="Decouverte de FastAPI et creation des endpoints d'authentification.",
                hours=7,
                status="validated",
            ),
            JournalDeFormation(
                apprenti_id=users["apprenti1"].id,
                date=now - timedelta(days=3),
                description="Mise en place de PostgreSQL et migrations Alembic.",
                hours=8,
                status="submitted",
            ),
            JournalDeFormation(
                apprenti_id=users["apprenti2"].id,
                date=now - timedelta(days=6),
                description="Onboarding frontend et mise en place des maquettes.",
                hours=6,
                status="validated",
            ),
            JournalDeFormation(
                apprenti_id=users["apprenti2"].id,
                date=now - timedelta(days=2),
                description="Implementation des composants et tests end-to-end.",
                hours=7,
                status="draft",
            ),
        ]
        db.add_all(journals)
        db.flush()

        # --- Livrables ---
        deliverables = [
            Deliverable(
                apprenti_id=users["apprenti1"].id,
                title="Spec API",
                description="Documentation OpenAPI des endpoints exposes.",
                status="submitted",
                file_name="spec-api.pdf",
                file_type="pdf",
                submitted_date=now - timedelta(days=2),
            ),
            Deliverable(
                apprenti_id=users["apprenti1"].id,
                title="Tests backend",
                description="Suite de tests pytest pour auth et utilisateurs.",
                status="reviewed",
                file_name="tests-backend.zip",
                file_type="zip",
                submitted_date=now - timedelta(days=5),
                reviewed_date=now - timedelta(days=3),
            ),
            Deliverable(
                apprenti_id=users["apprenti2"].id,
                title="Maquettes UI",
                description="Ecrans principaux en Figma.",
                status="approved",
                file_name="maquettes-ui.fig",
                file_type="fig",
                submitted_date=now - timedelta(days=4),
                reviewed_date=now - timedelta(days=1),
            ),
            Deliverable(
                apprenti_id=users["apprenti2"].id,
                title="Plan de tests",
                description="Plan de tests E2E Cypress.",
                status="submitted",
                file_name="plan-tests.pdf",
                file_type="pdf",
                submitted_date=now - timedelta(days=1),
            ),
        ]
        db.add_all(deliverables)
        db.flush()

        # --- Commentaires (sur journaux et livrables) ---
        comments = [
            Comment(
                author_id=users["tuteur"].id,
                journal_id=journals[0].id,
                content="Bon detail, pense a ajouter les pre-requis installes.",
            ),
            Comment(
                author_id=users["maitre"].id,
                deliverable_id=deliverables[1].id,
                content="Tests clairs, ajoute un scenario d'echec auth.",
            ),
            Comment(
                author_id=users["tuteur2"].id,
                journal_id=journals[3].id,
                content="Valide, continue sur les tests d'accessibilite.",
            ),
        ]
        db.add_all(comments)

        # --- Templates de competences + evaluations ---
        templates = [
            CompetenceTemplate(name="Piloter un projet", category="Gestion de projet", description="Planifier et suivre un projet numerique", display_order=1, created_by=users["coordinatrice"].id),
            CompetenceTemplate(name="API Backend", category="Technique", description="Developper et tester des API REST securisees", display_order=2, created_by=users["tuteur"].id),
            CompetenceTemplate(name="Frontend React", category="Technique", description="Construire une interface reactive et accessible", display_order=3, created_by=users["intervenant"].id),
        ]
        db.add_all(templates)
        db.flush()

        evaluations = [
            CompetenceEvaluation(
                competence_template_id=templates[0].id,
                apprenti_id=users["apprenti1"].id,
                evaluator_id=users["maitre"].id,
                rating=4,
                semester="S1",
                comments="Autonome sur la planification hebdo.",
                evaluation_date=now - timedelta(days=2),
            ),
            CompetenceEvaluation(
                competence_template_id=templates[1].id,
                apprenti_id=users["apprenti1"].id,
                evaluator_id=users["tuteur"].id,
                rating=3,
                semester="S1",
                comments="Bonne base FastAPI, a renforcer sur les tests.",
                evaluation_date=now - timedelta(days=1),
            ),
            CompetenceEvaluation(
                competence_template_id=templates[2].id,
                apprenti_id=users["apprenti2"].id,
                evaluator_id=users["intervenant"].id,
                rating=4,
                semester="S1",
                comments="Design soigne et composants reutilisables.",
                evaluation_date=now - timedelta(days=1),
            ),
            CompetenceEvaluation(
                competence_template_id=templates[1].id,
                apprenti_id=users["apprenti2"].id,
                evaluator_id=users["tuteur2"].id,
                rating=2,
                semester="S1",
                comments="Doit pratiquer plus pour gagner en confiance backend.",
                evaluation_date=now - timedelta(days=3),
            ),
        ]
        db.add_all(evaluations)

        # --- Grille de competences (ancien modele) ---
        grids = [
            CompetenceGrid(
                apprenti_id=users["apprenti1"].id,
                evaluator_id=users["tuteur"].id,
                competence_name="FastAPI",
                competence_category="Backend",
                level=3,
                max_level=5,
                comments="Connaissance solide des dependances et de la securite.",
            ),
            CompetenceGrid(
                apprenti_id=users["apprenti2"].id,
                evaluator_id=users["intervenant"].id,
                competence_name="React",
                competence_category="Frontend",
                level=4,
                max_level=5,
                comments="Maquettage propre, reste a couvrir l'accessibilite.",
            ),
        ]
        db.add_all(grids)

        # --- Rapport et notes mensuelles (donnees legeres pour coherence) ---
        reports = [
            Rapport(
                apprenti_id=users["apprenti1"].id,
                title="Rapport S1",
                content="Synthese des travaux du semestre.",
                submitted_date=now - timedelta(days=1),
                status="submitted",
            )
        ]
        monthly_notes = [
            NoteMensuelle(
                apprenti_id=users["apprenti1"].id,
                tutor_id=users["tuteur"].id,
                month=now.month,
                year=now.year,
                note=15,
                comments="Bonne progression globale.",
            )
        ]
        db.add_all(reports + monthly_notes)

        # --- Calendrier ecole ---
        calendar_events = [
            SchoolCalendar(
                title="Semaine de cours - Backend",
                description="Architecture API et securite JWT.",
                event_type="course",
                start_date=now + timedelta(days=5),
                end_date=now + timedelta(days=9),
                promotion_id=promo.id,
                is_all_day=True,
                location="Campus Paris",
            ),
            SchoolCalendar(
                title="Examen S1",
                description="Epreuve ecrite sur les services web.",
                event_type="exam",
                start_date=now + timedelta(days=15),
                end_date=now + timedelta(days=15),
                promotion_id=promo.id,
                is_all_day=True,
                location="Campus Lyon",
            ),
            SchoolCalendar(
                title="Atelier suivis Alex",
                description="Point hebdo avec tuteur et maitre.",
                event_type="course",
                start_date=now + timedelta(days=3),
                end_date=now + timedelta(days=3),
                apprenti_id=users["apprenti1"].id,
                is_all_day=False,
                location="Visio",
            ),
        ]
        db.add_all(calendar_events)

        db.commit()

        print("Base de donnees remplie avec le jeu de donnees partage.")
        print(f"   Utilisateurs: {len(users)} (emails .com, admin={admin_email})")
        print(f"   Journaux: {len(journals)}, Livrables: {len(deliverables)}, Commentaires: {len(comments)}")
        print(f"   Competences: {len(templates)} templates, {len(evaluations)} evaluations, {len(grids)} grilles")
        print(f"   Evenements calendrier: {len(calendar_events)}, Entreprises: {len(entreprises)}, Promotions: 1")
    except Exception as exc:  # pragma: no cover - simple CLI helper
        db.rollback()
        print(f"Erreur lors du seed: {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_shared_dataset()
