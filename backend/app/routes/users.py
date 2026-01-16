from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.dependencies.auth import get_current_user
from app.models.role import UserRole
from app.db.sql_models import User
from app.schemas.user import UserCreate, UserResponse
from app.schemas.password import ChangePasswordRequest, FirstLoginChangePasswordRequest
from app.services.user_service import UserService
from app.dependencies.auth import get_user_service
from pydantic import BaseModel

router = APIRouter(prefix="/users", tags=["users"])

class UserProfileUpdate(BaseModel):
    """Schema pour la mise à jour du profil utilisateur"""
    full_name: Optional[str] = None
    phone: Optional[str] = None
    civility: Optional[str] = None
    birthDate: Optional[str] = None
    nationality: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    socialSecurityNumber: Optional[str] = None

    class Config:
        schema_extra = {
            "example": {
                "full_name": "Jean Dupont",
                "phone": "+33612345678",
                "civility": "M",
                "birthDate": "1990-01-15",
                "nationality": "Française",
                "address": "123 Rue de la Paix",
                "city": "Paris",
                "postalCode": "75001",
                "socialSecurityNumber": "1 23 45 678 901 234"
            }
        }

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> UserResponse:
    """
    Crée un nouvel utilisateur (réservé à la coordinatrice).
    Retourne l'utilisateur créé (le mot de passe temporaire est envoyé par email).
    """
    try:
        user, temp_password = await user_service.create_user(
            email=user_data.email,
            first_name=user_data.first_name,
            last_name=user_data.last_name,
            role=user_data.role,
            created_by=str(current_user.id),
            etablissement_id=getattr(user_data, 'etablissement_id', None),
            promotion_id=getattr(user_data, 'promotion_id', None)
        )
        user_response = UserResponse.from_orm(user)
        # Ajouter le mot de passe temporaire à la réponse
        return {
            **user_response.dict(),
            "temporary_password": temp_password
        }
    except PermissionError as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/", response_model=List[UserResponse])
async def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    role: Optional[UserRole] = None,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> List[UserResponse]:
    """
    Liste les utilisateurs (réservé à la coordinatrice).
    Peut être filtré par rôle et paginé.
    """
    users = await user_service.list_users(
        requesting_user_id=str(current_user.id),
        skip=skip,
        limit=limit,
        role=role
    )
    return [UserResponse.from_orm(user) for user in users]

# Routes for /me MUST come before /{user_id} so FastAPI routes them correctly
@router.get("/me", response_model=UserResponse)
async def get_current_profile(
    current_user: User = Depends(get_current_user)
) -> UserResponse:
    """
    Récupère le profil de l'utilisateur actuel.
    """
    return UserResponse.from_orm(current_user)

@router.patch("/me", response_model=UserResponse)
async def update_current_profile(
    profile_data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> UserResponse:
    """
    Met à jour le profil de l'utilisateur actuel.
    Les champs null ne sont pas mis à jour.
    """
    try:
        updated_user = await user_service.update_profile(
            user_id=str(current_user.id),
            full_name=profile_data.full_name,
            phone=profile_data.phone,
            civility=profile_data.civility,
            birthDate=profile_data.birthDate,
            nationality=profile_data.nationality,
            address=profile_data.address,
            city=profile_data.city,
            postalCode=profile_data.postalCode,
            socialSecurityNumber=profile_data.socialSecurityNumber
        )
        if not updated_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utilisateur non trouvé"
            )
        return UserResponse.from_orm(updated_user)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/change-password", response_model=UserResponse)
async def change_password(
    password_data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> UserResponse:
    """
    Change le mot de passe d'un utilisateur.
    """
    try:
        updated_user = await user_service.change_password(
            user_id=str(current_user.id),
            current_password=password_data.current_password,
            new_password=password_data.new_password
        )
        if not updated_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utilisateur non trouvé"
            )
        return UserResponse.from_orm(updated_user)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/first-login", response_model=UserResponse)
async def first_login_change_password(
    password_data: FirstLoginChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> UserResponse:
    """
    Change le mot de passe temporaire lors de la première connexion.
    """
    try:
        updated_user = await user_service.change_temp_password(
            user_id=str(current_user.id),
            temp_password=password_data.temp_password,
            new_password=password_data.new_password
        )
        if not updated_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utilisateur non trouvé"
            )
        return UserResponse.from_orm(updated_user)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

# Routes for /{user_id} come AFTER /me routes
@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> UserResponse:
    """
    Récupère les informations d'un utilisateur.
    Les permissions de lecture dépendent du rôle du demandeur.
    """
    user = await user_service.get_user_details(
        user_id=user_id,
        requesting_user_id=str(current_user.id)
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    return UserResponse.from_orm(user)

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: str,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> None:
    """
    Supprime un utilisateur (réservé à la coordinatrice).
    """
    try:
        success = await user_service.delete_user(
            user_id=user_id,
            requesting_user_id=str(current_user.id)
        )
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Utilisateur non trouvé"
            )
    except PermissionError as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(e)
        )

@router.post("/{user_id}/reset-password")
async def reset_temp_password(
    user_id: str,
    current_user: User = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
):
    """
    Régénère un mot de passe temporaire pour un utilisateur (réservé à la coordinatrice).
    Retourne le mot de passe temporaire généré.
    """
    try:
        user, temp_password = await user_service.reset_temp_password(user_id, str(current_user.id))
        user_response = UserResponse.from_orm(user)
        return {
            **user_response.dict(),
            "temporary_password": temp_password
        }
    except PermissionError as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )