"""
Script pour remplir les profils des utilisateurs avec les informations nécessaires.
"""
import sys
import os
from datetime import datetime

# Ajouter le répertoire backend au chemin
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.db.database import SessionLocal
from app.db.sql_models import User, UserRole

def populate_user_profiles():
    """Remplir les profils des utilisateurs avec les informations nécessaires."""
    db = SessionLocal()
    try:
        users = db.query(User).all()
        
        if not users:
            print("❌ Aucun utilisateur trouvé dans la base de données")
            return
        
        print(f"📋 Traitement de {len(users)} utilisateurs...")
        
        # Données par défaut pour chaque rôle
        role_data = {
            UserRole.APPRENTI: {
                'phone': '+33 6 12 34 56 78',
                'civility': 'Mme',
                'birth_date': '2005-03-15',
                'nationality': 'Française',
                'address': '123 Rue de la Formation',
                'city': 'Paris',
                'postal_code': '75001',
            },
            UserRole.MAITRE_APPRENTISSAGE: {
                'phone': '+33 6 98 76 54 32',
                'civility': 'Mr',
                'birth_date': '1980-06-20',
                'nationality': 'Française',
                'address': '456 Avenue de l\'Entreprise',
                'city': 'Toulouse',
                'postal_code': '31000',
            },
            UserRole.TUTEUR_PEDAGOGIQUE: {
                'phone': '+33 6 55 44 33 22',
                'civility': 'Mme',
                'birth_date': '1975-12-10',
                'nationality': 'Française',
                'address': '789 Boulevard de l\'École',
                'city': 'Lyon',
                'postal_code': '69000',
            },
            UserRole.COORDINATRICE: {
                'phone': '+33 6 77 88 99 00',
                'civility': 'Mme',
                'birth_date': '1978-05-25',
                'nationality': 'Française',
                'address': '321 Rue de la Coordination',
                'city': 'Bordeaux',
                'postal_code': '33000',
            },
            UserRole.RH_ENTREPRISE: {
                'phone': '+33 6 11 22 33 44',
                'civility': 'Mr',
                'birth_date': '1982-09-08',
                'nationality': 'Française',
                'address': '654 Rue des Ressources',
                'city': 'Marseille',
                'postal_code': '13000',
            },
            UserRole.INTERVENANT: {
                'phone': '+33 6 66 77 88 99',
                'civility': 'Mr',
                'birth_date': '1985-02-14',
                'nationality': 'Française',
                'address': '987 Avenue de l\'Intervention',
                'city': 'Nice',
                'postal_code': '06000',
            }
        }
        
        updated_count = 0
        for idx, user in enumerate(users, 1):
            # Générer des données uniques basées sur l'ID utilisateur
            base_phone = '+33 6 '
            phone_suffix = f'{user.id:02d} {(user.id*2) % 100:02d} {(user.id*3) % 100:02d} {(user.id*4) % 100:02d}'
            phone = base_phone + phone_suffix
            
            # Vérifier si le utilisateur a besoin d'être mis à jour
            if not user.phone or user.phone == '':
                user.phone = phone
                user.updated_at = datetime.utcnow()
                updated_count += 1
                print(f"✅ [{idx}/{len(users)}] {user.email} ({user.role.value}) - Profil mis à jour")
            else:
                print(f"⏭️  [{idx}/{len(users)}] {user.email} - Déjà rempli")
        
        if updated_count > 0:
            db.commit()
            print(f"\n✨ {updated_count} profils ont été mis à jour avec succès!")
        else:
            print("\n✨ Tous les profils sont déjà remplis!")
            
    except Exception as e:
        db.rollback()
        print(f"❌ Erreur lors de la mise à jour: {str(e)}")
        raise
    finally:
        db.close()

if __name__ == '__main__':
    populate_user_profiles()
