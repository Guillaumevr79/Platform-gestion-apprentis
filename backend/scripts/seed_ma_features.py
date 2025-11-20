"""
Script de seed pour les fonctionnalités MA1-MA5.
Crée des données de test : journaux, livrables, commentaires, compétences, calendrier.
"""
import sys
import os
from datetime import datetime, timedelta

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.db.database import SessionLocal, init_db
from app.repositories.sql_repositories import (
    UserRepository, JournalRepository, DeliverableRepository,
    CommentRepository, CompetenceRepository, SchoolCalendarRepository
)
from app.db.sql_models import UserRole


def seed_ma_features():
    """Seed des fonctionnalités MA1-MA5"""
    print("🌱 Démarrage du seed pour les fonctionnalités MA...")
    
    # Initialize database
    init_db()
    db = SessionLocal()
    
    try:
        # Repositories
        user_repo = UserRepository(db)
        journal_repo = JournalRepository(db)
        deliverable_repo = DeliverableRepository(db)
        comment_repo = CommentRepository(db)
        competence_repo = CompetenceRepository(db)
        calendar_repo = SchoolCalendarRepository(db)
        
        # Récupérer les utilisateurs existants
        print("\n📋 Recherche des utilisateurs...")
        all_users = user_repo.list_all(skip=0, limit=100)
        
        # Trouver un MA et un apprenti
        ma_user = next((u for u in all_users if u.role == UserRole.MAITRE_APPRENTISSAGE), None)
        apprenti_user = next((u for u in all_users if u.role == UserRole.APPRENTI), None)
        
        if not ma_user:
            print("⚠️  Aucun Maître d'Apprentissage trouvé. Créez d'abord un utilisateur MA.")
            return
        
        if not apprenti_user:
            print("⚠️  Aucun Apprenti trouvé. Créez d'abord un utilisateur Apprenti.")
            return
        
        print(f"✅ MA trouvé: {ma_user.email} (ID: {ma_user.id})")
        print(f"✅ Apprenti trouvé: {apprenti_user.email} (ID: {apprenti_user.id})")
        
        # MA1: Créer des journaux de formation
        print("\n📝 MA1: Création de journaux de formation...")
        journals_data = [
            {
                "date": datetime.utcnow() - timedelta(days=5),
                "description": "Travail sur l'API REST avec FastAPI. Création des endpoints CRUD pour les utilisateurs.",
                "hours": 7,
                "status": "submitted"
            },
            {
                "date": datetime.utcnow() - timedelta(days=3),
                "description": "Migration de MongoDB vers PostgreSQL. Apprentissage de SQLAlchemy.",
                "hours": 8,
                "status": "validated"
            },
            {
                "date": datetime.utcnow() - timedelta(days=1),
                "description": "Développement des tests unitaires avec pytest. Coverage à 85%.",
                "hours": 6,
                "status": "draft"
            }
        ]
        
        journals = []
        for journal_data in journals_data:
            journal = journal_repo.create(
                apprenti_id=apprenti_user.id,
                **journal_data
            )
            journals.append(journal)
            print(f"   ✓ Journal créé: {journal.description[:50]}... (ID: {journal.id})")
        
        # MA2: Créer des livrables
        print("\n📄 MA2: Création de livrables...")
        deliverables_data = [
            {
                "title": "Rapport d'alternance - Mois 1",
                "description": "Rapport détaillant les activités et compétences acquises durant le premier mois.",
                "file_name": "rapport_mois1.pdf",
                "file_type": "pdf",
                "status": "submitted"
            },
            {
                "title": "Documentation API REST",
                "description": "Documentation complète de l'API avec exemples d'utilisation.",
                "file_name": "api_documentation.md",
                "file_type": "markdown",
                "status": "reviewed"
            },
            {
                "title": "Diagramme d'architecture",
                "description": "Schéma UML de l'architecture applicative.",
                "file_name": "architecture.drawio",
                "file_type": "drawio",
                "status": "approved"
            }
        ]
        
        deliverables = []
        for deliverable_data in deliverables_data:
            deliverable = deliverable_repo.create(
                apprenti_id=apprenti_user.id,
                **deliverable_data
            )
            deliverables.append(deliverable)
            print(f"   ✓ Livrable créé: {deliverable.title} (ID: {deliverable.id})")
        
        # MA3: Créer des commentaires
        print("\n💬 MA3: Création de commentaires...")
        
        # Commentaires sur journals
        for journal in journals[:2]:
            comment = comment_repo.create(
                author_id=ma_user.id,
                content=f"Excellent travail sur cette activité ! Continue comme ça.",
                journal_id=journal.id
            )
            print(f"   ✓ Commentaire sur journal {journal.id}: {comment.content[:40]}...")
        
        # Commentaires sur deliverables
        for deliverable in deliverables[:2]:
            comment = comment_repo.create(
                author_id=ma_user.id,
                content=f"Bon livrable, mais pense à ajouter plus de détails techniques.",
                deliverable_id=deliverable.id
            )
            print(f"   ✓ Commentaire sur livrable {deliverable.id}: {comment.content[:40]}...")
        
        # MA4: Créer la grille de compétences
        print("\n📊 MA4: Création de la grille de compétences...")
        competences_data = [
            {
                "competence_name": "Développement Backend",
                "competence_category": "Technique",
                "level": 4,
                "max_level": 5,
                "comments": "Maîtrise de FastAPI et SQLAlchemy. Excellente progression."
            },
            {
                "competence_name": "Développement Frontend",
                "competence_category": "Technique",
                "level": 3,
                "max_level": 5,
                "comments": "Bonne maîtrise de React, à améliorer sur les tests."
            },
            {
                "competence_name": "Communication",
                "competence_category": "Comportemental",
                "level": 4,
                "max_level": 5,
                "comments": "Très bonne communication avec l'équipe."
            },
            {
                "competence_name": "Gestion de projet",
                "competence_category": "Organisationnel",
                "level": 3,
                "max_level": 5,
                "comments": "Bonne organisation, mais peut améliorer l'estimation des délais."
            },
            {
                "competence_name": "Base de données",
                "competence_category": "Technique",
                "level": 4,
                "max_level": 5,
                "comments": "Excellente compréhension des SGBD relationnels."
            }
        ]
        
        competences = []
        for competence_data in competences_data:
            competence = competence_repo.create(
                apprenti_id=apprenti_user.id,
                evaluator_id=ma_user.id,
                **competence_data
            )
            competences.append(competence)
            print(f"   ✓ Compétence évaluée: {competence.competence_name} - Niveau {competence.level}/{competence.max_level}")
        
        # MA5: Créer le calendrier école
        print("\n📅 MA5: Création du calendrier école...")
        calendar_data = [
            {
                "title": "Cours - Développement Web Avancé",
                "description": "Module sur React, Next.js et TypeScript",
                "event_type": "course",
                "start_date": datetime.utcnow() + timedelta(days=7),
                "end_date": datetime.utcnow() + timedelta(days=7, hours=4),
                "location": "Salle 203",
                "is_all_day": False
            },
            {
                "title": "Examen - Architecture Logicielle",
                "description": "QCM + exercices pratiques",
                "event_type": "exam",
                "start_date": datetime.utcnow() + timedelta(days=14),
                "end_date": datetime.utcnow() + timedelta(days=14, hours=2),
                "location": "Amphithéâtre A",
                "is_all_day": False
            },
            {
                "title": "Absence - Formation interne entreprise",
                "description": "Formation sur les nouvelles méthodologies agiles",
                "event_type": "absence",
                "start_date": datetime.utcnow() + timedelta(days=21),
                "end_date": datetime.utcnow() + timedelta(days=21),
                "apprenti_id": apprenti_user.id,
                "is_all_day": True
            },
            {
                "title": "Vacances - Noël",
                "description": "Fermeture de l'école pour les fêtes de fin d'année",
                "event_type": "holiday",
                "start_date": datetime.utcnow() + timedelta(days=30),
                "end_date": datetime.utcnow() + timedelta(days=45),
                "is_all_day": True
            }
        ]
        
        events = []
        for event_data in calendar_data:
            event = calendar_repo.create(**event_data)
            events.append(event)
            print(f"   ✓ Événement créé: {event.title} - {event.event_type} - {event.start_date.strftime('%d/%m/%Y')}")
        
        # Résumé
        print("\n" + "="*60)
        print("✅ SEED TERMINÉ AVEC SUCCÈS!")
        print("="*60)
        print(f"📝 {len(journals)} journaux de formation créés (MA1)")
        print(f"📄 {len(deliverables)} livrables créés (MA2)")
        print(f"💬 {len(journals[:2]) + len(deliverables[:2])} commentaires créés (MA3)")
        print(f"📊 {len(competences)} compétences évaluées (MA4)")
        print(f"📅 {len(events)} événements de calendrier créés (MA5)")
        print("="*60)
        
        print("\n🚀 Vous pouvez maintenant tester les endpoints:")
        print(f"   GET /api/journals/apprenti/{apprenti_user.id}")
        print(f"   GET /api/deliverables/apprenti/{apprenti_user.id}")
        print(f"   GET /api/competences/apprenti/{apprenti_user.id}")
        print(f"   GET /api/calendar/my-events")
        print("\n")
        
    except Exception as e:
        print(f"\n❌ Erreur lors du seed: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
    finally:
        db.close()


if __name__ == "__main__":
    seed_ma_features()
