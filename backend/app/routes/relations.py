from typing import List
from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.relation import (
    UserRelationCreate,
    UserRelationResponse,
    UserWithRelationType,
)
from app.schemas.user import UserResponse
from app.services.relation_service import RelationService
from app.dependencies.auth import get_relation_service

router = APIRouter(prefix="/relations", tags=["relations"])

@router.post("/", response_model=UserRelationResponse)
async def create_relation(
    relation_data: UserRelationCreate,
    current_user: dict = Depends(get_current_user),
    relation_service: RelationService = Depends(get_relation_service)
) -> UserRelationResponse:
    """
    Crée une nouvelle relation apprenti-responsable (réservé à la coordinatrice).
    """
    relation, message = await relation_service.assign_relation(
        apprenti_id=relation_data.apprenti_id,
        responsable_id=relation_data.responsable_id,
        relation_type=relation_data.relation_type,
        assigned_by=current_user.id
    )
    
    if not relation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message
        )
    return UserRelationResponse.from_orm(relation)

@router.get("/apprenti/{apprenti_id}/responsables", response_model=List[UserWithRelationType])
async def get_apprenti_responsables(
    apprenti_id: str,
    current_user: dict = Depends(get_current_user),
    relation_service: RelationService = Depends(get_relation_service)
 ) -> List[UserWithRelationType]:
    """
    Récupère tous les responsables d'un apprenti.
    Accessible par :
    - la coordinatrice
    - l'apprenti lui-même
    - les responsables de cet apprenti
    """
    responsables = await relation_service.get_apprenti_responsables(
        apprenti_id=apprenti_id,
        requesting_user_id=current_user.get("id")
    )
    if not responsables:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Aucun responsable trouvé ou accès non autorisé"
        )
    # Retourne une liste d'objets { user: UserResponse, relation_type: str }
    return [
        {"user": UserResponse.from_orm(user), "relation_type": relation_type}
        for user, relation_type in responsables
    ]

@router.get("/responsable/{responsable_id}/apprentis", response_model=List[UserResponse])
async def get_responsable_apprentis(
    responsable_id: str,
    current_user: dict = Depends(get_current_user),
    relation_service: RelationService = Depends(get_relation_service)
) -> List[UserResponse]:
    """
    Récupère tous les apprentis d'un responsable.
    Accessible par :
    - la coordinatrice
    - le responsable lui-même
    """
    apprentis = await relation_service.get_responsable_apprentis(
        responsable_id=responsable_id,
        requesting_user_id=current_user.get("_id")
    )
    return [UserResponse.from_orm(apprenti) for apprenti in apprentis]

@router.delete("/{relation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_relation(
    relation_id: str,
    current_user: dict = Depends(get_current_user),
    relation_service: RelationService = Depends(get_relation_service)
) -> None:
    """
    Supprime une relation (réservé à la coordinatrice).
    """
    success, message = await relation_service.remove_relation(
        relation_id=relation_id,
        requesting_user_id=current_user.get("_id")
    )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message
        )