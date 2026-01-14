import pytest
from types import SimpleNamespace
from datetime import datetime, timedelta

from app.db.sql_models import User, UserRole, Etablissement, Promotion, JournalDeFormation
from app.schemas.journal import JournalTemplateCreate
from app.routes.admin import create_journal_template


@pytest.mark.asyncio
async def test_create_journal_template_creates_journals(test_db):
    """Créer un JournalTemplate doit créer un JournalDeFormation par apprenti de la promo"""
    db = test_db

    # Créer établissement et promotion
    etab = Etablissement(name="ESEO Test", created_at=datetime.utcnow())
    db.add(etab)
    db.commit()
    db.refresh(etab)

    promo = Promotion(etablissement_id=etab.id, name="Promo2026", year=2026, created_at=datetime.utcnow())
    db.add(promo)
    db.commit()
    db.refresh(promo)

    # Créer deux apprentis dans la promotion
    apprenti1 = User(email="a1@example.com", first_name="A1", last_name="Appr", role=UserRole.APPRENTI, hashed_password="x", promotion_id=promo.id, created_at=datetime.utcnow())
    apprenti2 = User(email="a2@example.com", first_name="A2", last_name="Appr", role=UserRole.APPRENTI, hashed_password="x", promotion_id=promo.id, created_at=datetime.utcnow())
    db.add_all([apprenti1, apprenti2])
    db.commit()
    db.refresh(apprenti1)
    db.refresh(apprenti2)

    # Créer une coordinatrice (current_user)
    coordinatrice = User(email="coord@example.com", first_name="C", last_name="Coord", role=UserRole.COORDINATRICE, hashed_password="x", created_at=datetime.utcnow())
    db.add(coordinatrice)
    db.commit()
    db.refresh(coordinatrice)

    # Préparer la requête et le payload
    request = SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db_session=db)))

    template_data = JournalTemplateCreate(
        promotion_id=promo.id,
        etablissement_id=etab.id,
        title="Journal Test",
        description="desc",
        school_level="Ea3",
        deadline=datetime.utcnow() + timedelta(days=7)
    )

    # Appeler la route (fonction) directement
    response = await create_journal_template(template_data, request, current_user=coordinatrice)

    # Vérifier que des journaux ont été créés pour les apprentis
    template_id = response.id
    journals = db.query(JournalDeFormation).filter(JournalDeFormation.template_id == template_id).all()

    assert len(journals) == 2
    apprenti_ids = {j.apprenti_id for j in journals}
    assert apprenti1.id in apprenti_ids and apprenti2.id in apprenti_ids
