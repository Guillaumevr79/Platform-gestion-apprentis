"""
Routes pour les livrables (MA2).
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status, Request
from app.dependencies.auth import get_current_user
from app.schemas.deliverable import DeliverableCreate, DeliverableUpdate, DeliverableResponse
from app.services.deliverable_service import DeliverableService
from app.db.sql_models import User

router = APIRouter(prefix="/deliverables", tags=["deliverables"])


def get_deliverable_service(request: Request) -> DeliverableService:
    """Dependency pour obtenir le DeliverableService"""
    return request.app.state.deliverable_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=DeliverableResponse)
async def create_deliverable(
    deliverable_data: DeliverableCreate,
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Créer un livrable.
    Un apprenti ne peut créer que son propre livrable.
    """
    try:
        deliverable = await deliverable_service.create_deliverable(deliverable_data, current_user)
        return deliverable
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/my-deliverables", response_model=List[DeliverableResponse])
async def list_my_deliverables(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Lister mes livrables (apprenti), les livrables de mes apprentis (MA), ou tous les livrables (coordinatrice).
    """
    try:
        deliverables = await deliverable_service.list_my_apprentis_deliverables(
            current_user, skip, limit
        )
        return deliverables
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/apprenti/{apprenti_id}", response_model=List[DeliverableResponse])
async def list_deliverables_by_apprenti(
    apprenti_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Lister les livrables d'un apprenti spécifique (MA2).
    """
    try:
        deliverables = await deliverable_service.list_deliverables_by_apprenti(
            apprenti_id, current_user, skip, limit
        )
        return deliverables
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{deliverable_id}", response_model=DeliverableResponse)
async def get_deliverable(
    deliverable_id: int,
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Récupérer un livrable par ID.
    """
    try:
        deliverable = await deliverable_service.get_deliverable(deliverable_id, current_user)
        if not deliverable:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Livrable introuvable")
        return deliverable
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{deliverable_id}", response_model=DeliverableResponse)
async def update_deliverable(
    deliverable_id: int,
    deliverable_data: DeliverableUpdate,
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Mettre à jour un livrable (status, etc.).
    """
    try:
        deliverable = await deliverable_service.update_deliverable(deliverable_id, deliverable_data, current_user)
        if not deliverable:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Livrable introuvable")
        return deliverable
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{deliverable_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_deliverable(
    deliverable_id: int,
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Supprimer un livrable.
    """
    try:
        deleted = await deliverable_service.delete_deliverable(deliverable_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Livrable introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.post("/{deliverable_id}/submit", response_model=DeliverableResponse)
async def submit_deliverable(
    deliverable_id: int,
    current_user: User = Depends(get_current_user),
    deliverable_service: DeliverableService = Depends(get_deliverable_service)
):
    """
    Soumettre un livrable (passer le statut de brouillon à soumis).
    Seul l'apprenti propriétaire du livrable peut le soumettre.
    """
    try:
        deliverable = await deliverable_service.get_deliverable(deliverable_id, current_user)
        if not deliverable:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Livrable introuvable")
        
        # Vérifier que l'utilisateur est l'apprenti propriétaire
        if deliverable.get("apprenti_id") != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Vous pouvez seulement soumettre vos propres livrables")
        
        # Vérifier que le livrable est en brouillon
        if deliverable.get("status") != "draft":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Seuls les livrables en brouillon peuvent être soumis")
        
        # Mettre à jour le statut
        update_data = DeliverableUpdate(status="submitted")
        updated_deliverable = await deliverable_service.update_deliverable(deliverable_id, update_data, current_user)
        
        return updated_deliverable
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
