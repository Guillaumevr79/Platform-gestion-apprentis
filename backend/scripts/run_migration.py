"""
Script pour appliquer la migration manuellement.

Ce script exécute la migration 001 qui ajoute les établissements et
met à jour les modèles Promotion et Journal.

Usage:
    python scripts/run_migration.py
"""
import sys
sys.path.append('/app')

from sqlalchemy import create_engine, text
from app.db.database import DATABASE_URL

def run_migration():
    """Exécute la migration 001"""
    print("=" * 60)
    print("Application de la migration 001")
    print("=" * 60)

    engine = create_engine(DATABASE_URL)

    try:
        with engine.connect() as conn:
            # Step 1: Créer la table etablissements
            print("\n[1/6] Création de la table etablissements...")
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS etablissements (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    address VARCHAR(500),
                    city VARCHAR(100),
                    postal_code VARCHAR(10),
                    phone VARCHAR(20),
                    email VARCHAR(255),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """))
            conn.commit()
            print("   ✓ Table etablissements créée")

            # Step 2: Insérer un établissement par défaut
            print("\n[2/6] Insertion de l'établissement par défaut (ESEO)...")
            result = conn.execute(text("SELECT COUNT(*) FROM etablissements")).scalar()
            if result == 0:
                conn.execute(text("""
                    INSERT INTO etablissements (name, city, created_at, updated_at)
                    VALUES ('ESEO', 'Angers', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """))
                conn.commit()
                print("   ✓ Établissement ESEO créé")
            else:
                print("   ⊚ Établissement déjà existant, pas d'insertion")

            # Step 3: Ajouter etablissement_id à promotions
            print("\n[3/6] Ajout de etablissement_id à la table promotions...")

            # Vérifier si la colonne existe déjà
            col_exists = conn.execute(text("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name = 'promotions' AND column_name = 'etablissement_id'
            """)).scalar()

            if col_exists == 0:
                conn.execute(text("""
                    ALTER TABLE promotions
                    ADD COLUMN etablissement_id INTEGER
                """))
                conn.commit()

                # Mettre à jour les promotions existantes
                conn.execute(text("""
                    UPDATE promotions
                    SET etablissement_id = (SELECT id FROM etablissements LIMIT 1)
                    WHERE etablissement_id IS NULL
                """))
                conn.commit()

                # Rendre la colonne NOT NULL et ajouter la foreign key
                conn.execute(text("""
                    ALTER TABLE promotions
                    ALTER COLUMN etablissement_id SET NOT NULL
                """))
                conn.execute(text("""
                    ALTER TABLE promotions
                    ADD CONSTRAINT promotions_etablissement_id_fkey
                    FOREIGN KEY (etablissement_id) REFERENCES etablissements(id) ON DELETE CASCADE
                """))
                conn.execute(text("""
                    CREATE INDEX IF NOT EXISTS idx_promotions_etablissement_id
                    ON promotions(etablissement_id)
                """))
                conn.commit()
                print("   ✓ Colonne etablissement_id ajoutée à promotions")
            else:
                print("   ⊚ Colonne etablissement_id déjà existante")

            # Step 4: Créer une promotion par défaut si nécessaire
            print("\n[4/6] Vérification de l'existence d'une promotion...")
            promo_count = conn.execute(text("SELECT COUNT(*) FROM promotions")).scalar()
            if promo_count == 0:
                conn.execute(text("""
                    INSERT INTO promotions (name, year, description, etablissement_id, created_at, updated_at)
                    VALUES (
                        'Promotion 2025',
                        2025,
                        'Promotion par défaut',
                        (SELECT id FROM etablissements LIMIT 1),
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP
                    )
                """))
                conn.commit()
                print("   ✓ Promotion par défaut créée")
            else:
                print(f"   ⊚ {promo_count} promotion(s) déjà existante(s)")

            # Step 5: Ajouter promotion_id à journals_formation
            print("\n[5/6] Ajout de promotion_id à la table journals_formation...")

            col_exists = conn.execute(text("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name = 'journals_formation' AND column_name = 'promotion_id'
            """)).scalar()

            if col_exists == 0:
                conn.execute(text("""
                    ALTER TABLE journals_formation
                    ADD COLUMN promotion_id INTEGER
                """))
                conn.commit()

                # Mettre à jour les journaux existants
                conn.execute(text("""
                    UPDATE journals_formation
                    SET promotion_id = (SELECT id FROM promotions LIMIT 1)
                    WHERE promotion_id IS NULL
                """))
                conn.commit()

                # Rendre la colonne NOT NULL et ajouter la foreign key
                conn.execute(text("""
                    ALTER TABLE journals_formation
                    ALTER COLUMN promotion_id SET NOT NULL
                """))
                conn.execute(text("""
                    ALTER TABLE journals_formation
                    ADD CONSTRAINT journals_formation_promotion_id_fkey
                    FOREIGN KEY (promotion_id) REFERENCES promotions(id) ON DELETE CASCADE
                """))
                conn.execute(text("""
                    CREATE INDEX IF NOT EXISTS idx_journals_promotion_id
                    ON journals_formation(promotion_id)
                """))
                conn.commit()
                print("   ✓ Colonne promotion_id ajoutée à journals_formation")
            else:
                print("   ⊚ Colonne promotion_id déjà existante")

            # Step 6: Ajouter deadline à journals_formation
            print("\n[6/6] Ajout de deadline à la table journals_formation...")

            col_exists = conn.execute(text("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name = 'journals_formation' AND column_name = 'deadline'
            """)).scalar()

            if col_exists == 0:
                conn.execute(text("""
                    ALTER TABLE journals_formation
                    ADD COLUMN deadline TIMESTAMP
                """))
                conn.commit()

                # Mettre à jour les journaux existants: deadline = date + 7 jours
                conn.execute(text("""
                    UPDATE journals_formation
                    SET deadline = date + INTERVAL '7 days'
                    WHERE deadline IS NULL
                """))
                conn.commit()

                # Rendre la colonne NOT NULL
                conn.execute(text("""
                    ALTER TABLE journals_formation
                    ALTER COLUMN deadline SET NOT NULL
                """))
                conn.execute(text("""
                    CREATE INDEX IF NOT EXISTS idx_journals_deadline
                    ON journals_formation(deadline)
                """))
                conn.commit()
                print("   ✓ Colonne deadline ajoutée à journals_formation")
            else:
                print("   ⊚ Colonne deadline déjà existante")

            print("\n" + "=" * 60)
            print("✓ Migration 001 appliquée avec succès!")
            print("=" * 60)

            # Afficher un résumé
            print("\nRésumé:")
            etab_count = conn.execute(text("SELECT COUNT(*) FROM etablissements")).scalar()
            promo_count = conn.execute(text("SELECT COUNT(*) FROM promotions")).scalar()
            journal_count = conn.execute(text("SELECT COUNT(*) FROM journals_formation")).scalar()

            print(f"  - Établissements: {etab_count}")
            print(f"  - Promotions: {promo_count}")
            print(f"  - Journaux: {journal_count}")
            print()

    except Exception as e:
        print(f"\n✗ Erreur lors de la migration: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    finally:
        engine.dispose()

if __name__ == "__main__":
    run_migration()
