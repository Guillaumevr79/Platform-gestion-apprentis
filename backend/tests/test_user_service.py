import pytest
from datetime import datetime
from app.models.role import UserRole
from app.models.user import User
from app.services.user_service import UserService
from tests.fixtures import (
    TEST_COORDINATRICE,
    TEST_APPRENTI,
    TEST_TUTEUR,
    FakeUserRepository,
    FakeRelationRepository
)

@pytest.fixture
def user_service():
    return UserService(FakeUserRepository(), FakeRelationRepository())

@pytest.mark.asyncio
async def test_create_user_as_coordinatrice(user_service):
    """Test la création d'un utilisateur par une coordinatrice"""
    # Arrange
    new_user_data = {
        "email": "new.user@eseo.fr",
        "first_name": "New",
        "last_name": "User",
        "role": UserRole.APPRENTI
    }

    # Act
    user, temp_password = await user_service.create_user(
        email=new_user_data["email"],
        first_name=new_user_data["first_name"],
        last_name=new_user_data["last_name"],
        role=new_user_data["role"],
        created_by=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert user is not None
    assert user.email == new_user_data["email"]
    assert user.role == new_user_data["role"]
    assert user.is_temp_password is True
    assert len(temp_password) >= 12

@pytest.mark.asyncio
async def test_create_user_not_coordinatrice(user_service):
    """Test que seule une coordinatrice peut créer des utilisateurs"""
    # Arrange
    new_user_data = {
        "email": "new.user@eseo.fr",
        "first_name": "New",
        "last_name": "User",
        "role": UserRole.APPRENTI
    }

    # Act & Assert
    with pytest.raises(PermissionError):
        await user_service.create_user(
            email=new_user_data["email"],
            first_name=new_user_data["first_name"],
            last_name=new_user_data["last_name"],
            role=new_user_data["role"],
            created_by=TEST_TUTEUR["_id"]
        )

@pytest.mark.asyncio
async def test_get_user_details_as_coordinatrice(user_service):
    """Test qu'une coordinatrice peut voir les détails de n'importe quel utilisateur"""
    # Act
    user = await user_service.get_user_details(
        user_id=TEST_APPRENTI["_id"],
        requesting_user_id=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert user is not None
    assert user.id == TEST_APPRENTI["_id"]

@pytest.mark.asyncio
async def test_get_user_details_as_self(user_service):
    """Test qu'un utilisateur peut voir ses propres détails"""
    # Act
    user = await user_service.get_user_details(
        user_id=TEST_APPRENTI["_id"],
        requesting_user_id=TEST_APPRENTI["_id"]
    )

    # Assert
    assert user is not None
    assert user.id == TEST_APPRENTI["_id"]

@pytest.mark.asyncio
async def test_list_users_as_coordinatrice(user_service):
    """Test que la coordinatrice peut lister tous les utilisateurs"""
    # Act
    users = await user_service.list_users(
        requesting_user_id=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert len(users) > 0
    assert any(u.role == UserRole.APPRENTI for u in users)

@pytest.mark.asyncio
async def test_list_users_not_coordinatrice(user_service):
    """Test que seule la coordinatrice peut lister les utilisateurs"""
    # Act
    users = await user_service.list_users(
        requesting_user_id=TEST_TUTEUR["_id"]
    )

    # Assert
    assert len(users) == 0

@pytest.mark.asyncio
async def test_change_temp_password(user_service):
    """Test le changement de mot de passe temporaire"""
    # Arrange
    temp_password = "TempPass123!"
    new_password = "NewSecurePass456!"

    # Act
    updated_user = await user_service.change_temp_password(
        user_id=TEST_APPRENTI["_id"],
        temp_password=temp_password,
        new_password=new_password
    )

    # Assert
    assert updated_user is not None
    assert updated_user.is_temp_password is False

@pytest.mark.asyncio
async def test_delete_user_as_coordinatrice(user_service):
    """Test que la coordinatrice peut supprimer un utilisateur"""
    # Act
    success = await user_service.delete_user(
        user_id=TEST_APPRENTI["_id"],
        requesting_user_id=TEST_COORDINATRICE["_id"]
    )

    # Assert
    assert success is True

@pytest.mark.asyncio
async def test_delete_user_not_coordinatrice(user_service):
    """Test que seule la coordinatrice peut supprimer un utilisateur"""
    # Act & Assert
    with pytest.raises(PermissionError):
        await user_service.delete_user(
            user_id=TEST_APPRENTI["_id"],
            requesting_user_id=TEST_TUTEUR["_id"]
        )