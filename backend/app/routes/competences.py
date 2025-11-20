"""
Routes pour la grille de compétences (MA4).
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from app.dependencies.auth import get_current_user
from app.schemas.competence import CompetenceCreate, CompetenceUpdate, CompetenceResponse, CompetenceGridSummary
from app.services.competence_service import CompetenceService
from app.db.sql_models import User

router = APIRouter(prefix="/competences-old", tags=["competences-old"])


def get_competence_service(request: Request) -> CompetenceService:
    """Dependency pour obtenir le CompetenceService"""
    return request.app.state.competence_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=CompetenceResponse)
async def create_competence(
    competence_data: CompetenceCreate,
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Créer une évaluation de compétence (MA4).
    Seul un MA ou coordinatrice peut évaluer.
    """
    try:
        competence = await competence_service.create_competence(competence_data, current_user)
        return competence
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/apprenti/{apprenti_id}", response_model=List[CompetenceResponse])
async def list_competences_by_apprenti(
    apprenti_id: int,
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Lister les compétences d'un apprenti.
    """
    try:
        competences = await competence_service.list_competences_by_apprenti(apprenti_id, current_user)
        return competences
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/apprenti/{apprenti_id}/summary", response_model=CompetenceGridSummary)
async def get_competence_grid_summary(
    apprenti_id: int,
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Obtenir un résumé de la grille de compétences d'un apprenti.
    """
    try:
        summary = await competence_service.get_competence_grid_summary(apprenti_id, current_user)
        return summary
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/my-evaluations", response_model=List[CompetenceResponse])
async def list_my_evaluations(
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Lister toutes les évaluations faites par le MA actuel.
    """
    try:
        evaluations = await competence_service.list_my_evaluations(current_user)
        return evaluations
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{competence_id}", response_model=CompetenceResponse)
async def get_competence(
    competence_id: int,
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Récupérer une évaluation par ID.
    """
    try:
        competence = await competence_service.get_competence(competence_id, current_user)
        if not competence:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation introuvable")
        return competence
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{competence_id}", response_model=CompetenceResponse)
async def update_competence(
    competence_id: int,
    competence_data: CompetenceUpdate,
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Mettre à jour une évaluation de compétence.
    """
    try:
        competence = await competence_service.update_competence(competence_id, competence_data, current_user)
        if not competence:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation introuvable")
        return competence
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{competence_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_competence(
    competence_id: int,
    current_user: User = Depends(get_current_user),
    competence_service: CompetenceService = Depends(get_competence_service)
):
    """
    Supprimer une évaluation.
    """
    try:
        deleted = await competence_service.delete_competence(competence_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
