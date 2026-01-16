#!/usr/bin/env python3
"""
Script pour supprimer tous les livrables avec status 'submitted'
"""
import sys
from pathlib import Path

# Ajouter le répertoire parent au PYTHONPATH
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.db.session import SessionLocal
from app.models.sql_models import Deliverable

def delete_submitted_deliverables():
    db = SessionLocal()
    try:
        # Récupérer tous les livrables submitted
        deliverables = db.query(Deliverable).filter(Deliverable.status == 'submitted').all()
        count = len(deliverables)
        
        if count == 0:
            print("Aucun livrable 'submitted' trouvé.")
            return
        
        print(f"Nombre de livrables 'submitted' trouvés: {count}")
        print("\nListe des livrables à supprimer:")
        for d in deliverables:
            print(f"  - ID: {d.id}, Titre: {d.title}, Apprenti ID: {d.apprenti_id}")
        
        confirm = input(f"\nVoulez-vous vraiment supprimer ces {count} livrables? (oui/non): ")
        if confirm.lower() not in ['oui', 'o', 'yes', 'y']:
            print("Annulation.")
            return
        
        # Supprimer les livrables
        for d in deliverables:
            db.delete(d)
        
        db.commit()
        print(f"\n✅ {count} livrables 'submitted' ont été supprimés avec succès.")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Erreur lors de la suppression: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    delete_submitted_deliverables()
