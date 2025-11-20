"""
Script pour créer les tables competence_templates et competence_evaluations
et ajouter des templates de compétences de base.
"""
import sys
import os

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.database import engine, SessionLocal
from app.db.sql_models import Base, CompetenceTemplate, CompetenceEvaluation, User, UserRole
from datetime import datetime


def create_tables():
    """Créer les tables dans la base de données"""
    print("Création des tables competence_templates et competence_evaluations...")
    Base.metadata.create_all(bind=engine)
    print("✅ Tables créées avec succès!")


def add_default_templates():
    """Ajouter des templates de compétences par défaut"""
    db = SessionLocal()
    
    try:
        # Trouver la coordinatrice pour created_by
        coordinatrice = db.query(User).filter(User.role == UserRole.COORDINATRICE).first()
        created_by_id = coordinatrice.id if coordinatrice else None
        
        # Vérifier si des templates existent déjà
        existing_count = db.query(CompetenceTemplate).count()
        if existing_count > 0:
            print(f"⚠️  {existing_count} template(s) existent déjà. Annulation de l'ajout.")
            return
        
        # Templates par catégorie
        templates = [
            # Gestion de projet
            {
                "name": "Piloter un projet",
                "category": "Gestion de projet",
                "description": "Capacité à gérer et coordonner un projet de bout en bout",
                "display_order": 1,
                "semester": "S1"
            },
            {
                "name": "Cadrer un projet",
                "category": "Gestion de projet",
                "description": "Définir le périmètre, les objectifs et les contraintes",
                "display_order": 2,
                "semester": "S1"
            },
            {
                "name": "Planifier et organiser",
                "category": "Gestion de projet",
                "description": "Établir un planning réaliste et organiser les tâches",
                "display_order": 3,
                "semester": "S2"
            },
            
            # Technique
            {
                "name": "Développement Backend",
                "category": "Technique",
                "description": "Compétences en développement côté serveur",
                "display_order": 10,
                "semester": "S1"
            },
            {
                "name": "Développement Frontend",
                "category": "Technique",
                "description": "Compétences en développement d'interfaces utilisateur",
                "display_order": 11,
                "semester": "S1"
            },
            {
                "name": "Base de données",
                "category": "Technique",
                "description": "Conception et gestion de bases de données",
                "display_order": 12,
                "semester": "S2"
            },
            {
                "name": "Architecture logicielle",
                "category": "Technique",
                "description": "Conception d'architectures scalables et maintenables",
                "display_order": 13,
                "semester": "S3"
            },
            
            # Communication
            {
                "name": "Qualité de rédaction",
                "category": "Communication",
                "description": "Clarté et qualité des documents écrits",
                "display_order": 20,
                "semester": "S1"
            },
            {
                "name": "Présentation orale",
                "category": "Communication",
                "description": "Capacité à présenter clairement ses idées",
                "display_order": 21,
                "semester": "S2"
            },
            {
                "name": "Communication d'équipe",
                "category": "Communication",
                "description": "Partage d'informations et collaboration",
                "display_order": 22,
                "semester": "S2"
            },
            
            # Analyse
            {
                "name": "Analyse des besoins",
                "category": "Analyse",
                "description": "Comprendre et formaliser les besoins utilisateurs",
                "display_order": 30,
                "semester": "S1"
            },
            {
                "name": "Résolution de problèmes",
                "category": "Analyse",
                "description": "Identifier et résoudre des problèmes complexes",
                "display_order": 31,
                "semester": "S2"
            },
            
            # Travail d'équipe
            {
                "name": "Collaboration",
                "category": "Travail d'équipe",
                "description": "Travailler efficacement en équipe",
                "display_order": 40,
                "semester": "S1"
            },
            {
                "name": "Esprit d'équipe",
                "category": "Travail d'équipe",
                "description": "Contribution positive à la dynamique d'équipe",
                "display_order": 41,
                "semester": "S2"
            },
            
            # Autonomie
            {
                "name": "Autonomie",
                "category": "Autonomie",
                "description": "Capacité à travailler de manière indépendante",
                "display_order": 50,
                "semester": "S1"
            },
            {
                "name": "Initiative",
                "category": "Autonomie",
                "description": "Prise d'initiative et proactivité",
                "display_order": 51,
                "semester": "S2"
            },
            {
                "name": "Gestion du temps",
                "category": "Autonomie",
                "description": "Organisation et respect des délais",
                "display_order": 52,
                "semester": "S2"
            },
            
            # Qualité
            {
                "name": "Rigueur",
                "category": "Qualité",
                "description": "Attention aux détails et précision",
                "display_order": 60,
                "semester": "S1"
            },
            {
                "name": "Tests et qualité du code",
                "category": "Qualité",
                "description": "Écriture de tests et respect des standards",
                "display_order": 61,
                "semester": "S2"
            },
        ]
        
        print(f"\n📝 Ajout de {len(templates)} templates de compétences...")
        
        for template_data in templates:
            template = CompetenceTemplate(
                name=template_data["name"],
                category=template_data["category"],
                description=template_data["description"],
                display_order=template_data["display_order"],
                semester=template_data.get("semester"),
                is_active=True,
                created_by=created_by_id,
                created_at=datetime.utcnow()
            )
            db.add(template)
            print(f"  ✅ {template_data['name']} ({template_data['category']})")
        
        db.commit()
        print(f"\n✅ {len(templates)} templates ajoutés avec succès!")
        
        # Afficher un résumé par catégorie
        print("\n📊 Résumé par catégorie:")
        categories = {}
        for template_data in templates:
            cat = template_data["category"]
            categories[cat] = categories.get(cat, 0) + 1
        
        for category, count in sorted(categories.items()):
            print(f"  • {category}: {count} compétence(s)")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Erreur: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("🚀 Initialisation du système de compétences\n")
    print("=" * 60)
    
    # Créer les tables
    create_tables()
    
    print("\n" + "=" * 60 + "\n")
    
    # Ajouter les templates par défaut
    add_default_templates()
    
    print("\n" + "=" * 60)
    print("✨ Initialisation terminée avec succès!")
    print("\n💡 Les tuteurs/MA peuvent maintenant évaluer leurs apprentis.")
    print("💡 Endpoint: POST /api/competences/evaluations")
