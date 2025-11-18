import pytest
from app.models.role import UserRole
from app.models.relation import UserRelation
from app.services.relation_service import RelationService
from tests.fixtures import (
    TEST_COORDINATRICE,
    TEST_APPRENTI,
    TEST_TUTEUR,
    TEST_MAITRE,
    FakeUserRepository,
    FakeRelationRepository
)

@pytest.fixture
def relation_service():
    return RelationService(FakeUserRepository(), FakeRelationRepository())

@pytest.mark.asyncio
async def test_assign_relation_as_coordinatrice(relation_service):
    """Test qu'une coordinatrice peut assigner une relation"""
    # Act
    relation, message = await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert relation is not None
    assert relation.apprenti_id == TEST_APPRENTI["_id"]
    assert relation.responsable_id == TEST_TUTEUR["_id"]
    assert relation.relation_type == "tuteur"
    assert relation.active is True

@pytest.mark.asyncio
async def test_assign_relation_not_coordinatrice(relation_service):
    """Test que seule une coordinatrice peut assigner une relation"""
    # Act
    relation, message = await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_TUTEUR["_id"]
    )

    # Assert
    assert relation is None
    assert "coordinatrice" in message.lower()

@pytest.mark.asyncio
async def test_assign_relation_invalid_role(relation_service):
    """Test la validation des rôles lors de l'assignation"""
    # Act (essayer d'assigner un apprenti comme tuteur)
    relation, message = await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_APPRENTI["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert relation is None
    assert "rôle" in message.lower()

@pytest.mark.asyncio
async def test_get_apprenti_responsables_as_coordinatrice(relation_service):
    """Test que la coordinatrice peut voir les responsables d'un apprenti"""
    # Arrange
    await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Act
    responsables = await relation_service.get_apprenti_responsables(
        apprenti_id=TEST_APPRENTI["_id"],
        requesting_user_id=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert len(responsables) > 0
    assert any(resp[0].id == TEST_TUTEUR["_id"] for resp in responsables)

@pytest.mark.asyncio
async def test_get_apprenti_responsables_as_self(relation_service):
    """Test qu'un apprenti peut voir ses propres responsables"""
    # Arrange
    await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Act
    responsables = await relation_service.get_apprenti_responsables(
        apprenti_id=TEST_APPRENTI["_id"],
        requesting_user_id=TEST_APPRENTI["_id"]
    )

    # Assert
    assert len(responsables) > 0
    assert any(resp[0].id == TEST_TUTEUR["_id"] for resp in responsables)

@pytest.mark.asyncio
async def test_get_responsable_apprentis(relation_service):
    """Test qu'un responsable peut voir ses apprentis"""
    # Arrange
    await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Act
    apprentis = await relation_service.get_responsable_apprentis(
        responsable_id=TEST_TUTEUR["_id"],
        requesting_user_id=TEST_TUTEUR["_id"]
    )

    # Assert
    assert len(apprentis) > 0
    assert any(apprenti.id == TEST_APPRENTI["_id"] for apprenti in apprentis)

@pytest.mark.asyncio
async def test_remove_relation_as_coordinatrice(relation_service):
    """Test que la coordinatrice peut supprimer une relation"""
    # Arrange
    relation, _ = await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Act
    success, message = await relation_service.remove_relation(
        relation_id=relation.id,
        requesting_user_id=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert success is True
    assert "supprimée" in message

@pytest.mark.asyncio
async def test_remove_relation_not_coordinatrice(relation_service):
    """Test que seule la coordinatrice peut supprimer une relation"""
    # Arrange
    relation, _ = await relation_service.assign_relation(
        apprenti_id=TEST_APPRENTI["_id"],
        responsable_id=TEST_TUTEUR["_id"],
        relation_type="tuteur",
        assigned_by=TEST_COORDINATRICE["_id"]
    )

    # Act
    success, message = await relation_service.remove_relation(
        relation_id=relation.id,
        requesting_user_id=TEST_TUTEUR["_id"]
    )

    # Assert
    assert success is False
    assert "coordinatrice" in message.lower()