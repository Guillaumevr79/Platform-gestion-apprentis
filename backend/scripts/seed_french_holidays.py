#!/usr/bin/env python3
"""
Script pour pré-remplir les jours fériés français dans le calendrier.

Usage:
    python scripts/seed_french_holidays.py                    # Année courante
    python scripts/seed_french_holidays.py --year 2026        # Année spécifique
    python scripts/seed_french_holidays.py --year 2026 --promotion-id 1  # Pour une promotion

Les jours fériés sont créés comme événements globaux (apprenti_id = None)
sauf si une promotion est spécifiée.
"""
import sys
import os
import argparse
from datetime import date, datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.database import SessionLocal
from app.db.sql_models import SchoolCalendar


def easter_date(year: int) -> date:
    """
    Calcule la date de Pâques pour une année donnée.
    Algorithme de Meeus/Jones/Butcher.
    """
    a = year % 19
    b = year // 100
    c = year % 100
    d = b // 4
    e = b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i = c // 4
    k = c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    month = (h + l - 7 * m + 114) // 31
    day = ((h + l - 7 * m + 114) % 31) + 1
    return date(year, month, day)


def get_french_holidays(year: int) -> list:
    """
    Retourne la liste des jours fériés français pour une année donnée.

    Returns:
        Liste de tuples (date, nom, description)
    """
    holidays = []

    # Jours fériés fixes
    fixed_holidays = [
        (date(year, 1, 1), "Jour de l'An", "Premier jour de l'année"),
        (date(year, 5, 1), "Fête du Travail", "Journée internationale des travailleurs"),
        (date(year, 5, 8), "Victoire 1945", "Commémoration de la fin de la Seconde Guerre mondiale"),
        (date(year, 7, 14), "Fête Nationale", "Commémoration de la prise de la Bastille"),
        (date(year, 8, 15), "Assomption", "Fête catholique de l'Assomption de Marie"),
        (date(year, 11, 1), "Toussaint", "Fête de tous les saints"),
        (date(year, 11, 11), "Armistice", "Commémoration de l'armistice de 1918"),
        (date(year, 12, 25), "Noël", "Fête de la Nativité"),
    ]
    holidays.extend(fixed_holidays)

    # Jours fériés mobiles (basés sur Pâques)
    easter = easter_date(year)
    mobile_holidays = [
        (easter + timedelta(days=1), "Lundi de Pâques", "Lendemain du dimanche de Pâques"),
        (easter + timedelta(days=39), "Ascension", "40 jours après Pâques"),
        (easter + timedelta(days=50), "Lundi de Pentecôte", "Lendemain du dimanche de Pentecôte"),
    ]
    holidays.extend(mobile_holidays)

    return sorted(holidays, key=lambda x: x[0])


def seed_holidays(year: int, promotion_id: int = None):
    """
    Insère les jours fériés dans la base de données.

    Args:
        year: Année pour laquelle créer les jours fériés
        promotion_id: ID de la promotion (optionnel, None = événement global)
    """
    db = SessionLocal()

    try:
        holidays = get_french_holidays(year)
        created_count = 0
        skipped_count = 0

        for holiday_date, name, description in holidays:
            # Vérifier si l'événement existe déjà
            existing = db.query(SchoolCalendar).filter(
                SchoolCalendar.title == name,
                SchoolCalendar.event_type == 'holiday',
                SchoolCalendar.start_date >= datetime.combine(holiday_date, datetime.min.time()),
                SchoolCalendar.start_date <= datetime.combine(holiday_date, datetime.max.time())
            ).first()

            if existing:
                print(f"⏭️  {name} ({holiday_date}) - existe déjà")
                skipped_count += 1
                continue

            # Créer l'événement
            event = SchoolCalendar(
                title=name,
                description=description,
                event_type="holiday",
                start_date=datetime.combine(holiday_date, datetime.min.time()),
                end_date=datetime.combine(holiday_date, datetime.max.time().replace(microsecond=0)),
                is_all_day=True,
                apprenti_id=None,  # Événement global
                promotion_id=promotion_id,
                location=None,
                meeting_link=None,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            db.add(event)
            print(f"✅ {name} ({holiday_date})")
            created_count += 1

        db.commit()

        print(f"\n{'='*50}")
        print(f"Résumé pour {year}:")
        print(f"  - Créés: {created_count}")
        print(f"  - Ignorés (existants): {skipped_count}")
        print(f"  - Total jours fériés: {len(holidays)}")
        if promotion_id:
            print(f"  - Promotion ID: {promotion_id}")
        else:
            print(f"  - Événements globaux (toutes les promotions)")

    except Exception as e:
        db.rollback()
        print(f"❌ Erreur: {e}")
        raise
    finally:
        db.close()


def main():
    parser = argparse.ArgumentParser(
        description="Pré-remplir les jours fériés français dans le calendrier"
    )
    parser.add_argument(
        "--year",
        type=int,
        default=datetime.now().year,
        help="Année pour laquelle créer les jours fériés (défaut: année courante)"
    )
    parser.add_argument(
        "--promotion-id",
        type=int,
        default=None,
        help="ID de la promotion (optionnel, défaut: événement global)"
    )

    args = parser.parse_args()

    print(f"🗓️  Création des jours fériés français pour {args.year}")
    print(f"{'='*50}\n")

    seed_holidays(args.year, args.promotion_id)


if __name__ == "__main__":
    main()
