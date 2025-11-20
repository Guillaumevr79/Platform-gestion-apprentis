"""Script pour créer des données de test pour les user stories MA (Maître d'Apprentissage)"""
from app.db.database import SessionLocal
from app.db.sql_models import JournalDeFormation, Deliverable, CompetenceGrid, SchoolCalendar
from datetime import datetime, timedelta

def seed_ma_data():
    """Créer des données de test pour l'apprenti ID 4"""
    db = SessionLocal()
    try:
        # Supprimer les anciennes données
        db.query(JournalDeFormation).delete()
        db.query(Deliverable).delete()
        db.query(CompetenceGrid).delete()
        db.query(SchoolCalendar).delete()
        
        # Créer des journaux pour l'apprenti ID 4
        journals = [
            JournalDeFormation(
                apprenti_id=4,
                date=datetime.now() - timedelta(days=4),
                description="Travail sur l'API REST avec FastAPI. Création des endpoints pour les journaux de formation.",
                hours=7.5,
                status='valide'
            ),
            JournalDeFormation(
                apprenti_id=4,
                date=datetime.now() - timedelta(days=2),
                description="Migration de MongoDB vers PostgreSQL. Apprentissage de SQLAlchemy.",
                hours=8.0,
                status='en_attente'
            ),
            JournalDeFormation(
                apprenti_id=4,
                date=datetime.now(),
                description="Développement des tests unitaires avec pytest. Couverture des endpoints API.",
                hours=6.5,
                status='brouillon'
            ),
        ]
        for j in journals:
            db.add(j)
        
        # Créer des livrables pour l'apprenti ID 4
        deliverables = [
            Deliverable(
                apprenti_id=4,
                title="Documentation API REST",
                description="Documentation complète de l'API avec Swagger/OpenAPI",
                status='submitted',
                file_name="doc_api_rest.pdf",
                file_type="pdf",
                submitted_date=datetime.now() - timedelta(days=1)
            ),
            Deliverable(
                apprenti_id=4,
                title="Tests unitaires backend",
                description="Suite de tests pour tous les services métier",
                status='reviewed',
                file_name="tests_backend.zip",
                file_type="zip",
                submitted_date=datetime.now() - timedelta(days=5),
                reviewed_date=datetime.now() - timedelta(days=2)
            ),
            Deliverable(
                apprenti_id=4,
                title="Refactoring architecture",
                description="Amélioration de l'architecture du projet",
                status='approved',
                file_name="refactoring.pdf",
                file_type="pdf",
                submitted_date=datetime.now() - timedelta(days=10),
                reviewed_date=datetime.now() - timedelta(days=7)
            ),
        ]
        for d in deliverables:
            db.add(d)
        
        # Créer des grilles de compétences pour l'apprenti ID 4
        competences = [
            CompetenceGrid(
                apprenti_id=4,
                competence_name="FastAPI et développement d'API",
                competence_category="Backend",
                level=3,
                max_level=5,
                comments="Bonne maîtrise de FastAPI, à approfondir sur les dépendances"
            ),
            CompetenceGrid(
                apprenti_id=4,
                competence_name="Base de données SQL",
                competence_category="Backend",
                level=2,
                max_level=5,
                comments="Compréhension correcte, à renforcer sur les requêtes complexes"
            ),
            CompetenceGrid(
                apprenti_id=4,
                competence_name="Tests unitaires",
                competence_category="Qualité",
                level=2,
                max_level=5,
                comments="Début de pratique, bon début"
            ),
            CompetenceGrid(
                apprenti_id=4,
                competence_name="Architecture logicielle",
                competence_category="Conception",
                level=2,
                max_level=5,
                comments="Comprend les patterns de base"
            ),
            CompetenceGrid(
                apprenti_id=4,
                competence_name="Git et versioning",
                competence_category="Outils",
                level=3,
                max_level=5,
                comments="Bonne pratique du workflow Git"
            ),
        ]
        for c in competences:
            db.add(c)
        
        # Créer un calendrier école pour l'apprenti ID 4
        calendars = [
            SchoolCalendar(
                apprenti_id=4,
                start_date=datetime.now() + timedelta(days=1),
                end_date=datetime.now() + timedelta(days=5),
                event_type='cours',
                title="Semaine de cours - Base de données avancées"
            ),
            SchoolCalendar(
                apprenti_id=4,
                start_date=datetime.now() + timedelta(days=10),
                end_date=datetime.now() + timedelta(days=12),
                event_type='examen',
                title="Examen Architecture Logicielle"
            ),
            SchoolCalendar(
                apprenti_id=4,
                start_date=datetime.now() + timedelta(days=20),
                end_date=datetime.now() + timedelta(days=24),
                event_type='cours',
                title="Semaine DevOps et CI/CD"
            ),
            SchoolCalendar(
                apprenti_id=4,
                start_date=datetime.now() + timedelta(days=30),
                end_date=datetime.now() + timedelta(days=30),
                event_type='autre',
                title="Soutenance projet tutoré"
            ),
        ]
        for cal in calendars:
            db.add(cal)
        
        db.commit()
        print('✅ Données de test créées pour l\'apprenti ID 4')
        print(f'   - {len(journals)} journaux')
        print(f'   - {len(deliverables)} livrables')
        print(f'   - {len(competences)} compétences')
        print(f'   - {len(calendars)} événements calendrier')
    except Exception as e:
        db.rollback()
        import traceback
        print(f'❌ ERREUR: {e}')
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    seed_ma_data()
