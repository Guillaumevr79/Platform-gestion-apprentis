import pytest
from types import SimpleNamespace
from datetime import datetime

from app.db.sql_models import User, UserRole, Etablissement, Promotion, DepositZone
from app.schemas.deposit_zone import DepositZoneTemplateCreate
from app.routes.deposit_zones import create_deposit_zone_template
from app.repositories.sql_repositories import UserRepository, DepositZoneTemplateRepository, DepositZoneRepository
from app.services.deposit_zone_service import DepositZoneService


@pytest.mark.asyncio
async def test_create_deposit_zone_template_creates_zones(test_db):
    """Créer un DepositZoneTemplate doit créer une DepositZone par apprenti de la promo"""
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

    # Préparer le service avec des repositories basés sur le test DB
    user_repo = UserRepository(db)
    tpl_repo = DepositZoneTemplateRepository(db)
    zone_repo = DepositZoneRepository(db)
    service = DepositZoneService(tpl_repo, zone_repo, user_repo)

    # Préparer la requête et le payload
    request = SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(deposit_zone_service=service, db_session=db)))

    template_data = DepositZoneTemplateCreate(
        promotion_id=promo.id,
        name="Zone Test Journaux",
        description="desc",
        deposit_type="journal"
    )

    # Appeler la route (fonction) directement
    response = await create_deposit_zone_template(template_data, request, current_user=coordinatrice)

    # Vérifier que des zones ont été créées pour les apprentis
    template_id = response.id
    zones = db.query(DepositZone).filter(DepositZone.template_id == template_id).all()

    assert len(zones) == 2
    apprenti_ids = {z.apprenti_id for z in zones}
    assert apprenti1.id in apprenti_ids and apprenti2.id in apprenti_ids
