"""
Routes API pour les évaluations de compétences (nouveau système).
Phase 1: Grille d'évaluation pour Tuteur/MA
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.dependencies.auth import get_current_user
from app.schemas.competence_evaluation import (
    CompetenceEvaluationCreate,
    CompetenceEvaluationUpdate,
    CompetenceEvaluationResponse,
    CompetenceGridResponse
)
from app.services.competence_evaluation_service import CompetenceEvaluationService
from app.db.sql_models import User

router = APIRouter(prefix="/competences/evaluations", tags=["competence_evaluations"])


def get_evaluation_service(request: Request) -> CompetenceEvaluationService:
    """Dependency pour obtenir le CompetenceEvaluationService"""
    return request.app.state.competence_evaluation_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=CompetenceEvaluationResponse)
async def create_evaluation(
    evaluation_data: CompetenceEvaluationCreate,
    current_user: User = Depends(get_current_user),
    service: CompetenceEvaluationService = Depends(get_evaluation_service)
):
    """
    Créer une évaluation de compétence.
    Seuls tuteur, MA, RH et coordinatrice peuvent évaluer.
    """
    try:
        evaluation = await service.create_evaluation(evaluation_data, current_user)
        return evaluation
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/my-evaluations", response_model=List[CompetenceEvaluationResponse])
async def list_my_evaluations(
    current_user: User = Depends(get_current_user),
    service: CompetenceEvaluationService = Depends(get_evaluation_service)
):
    """
    Lister toutes mes évaluations (en tant qu'évaluateur).
    """
    try:
        evaluations = await service.list_my_evaluations(current_user)
        return evaluations
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{evaluation_id}", response_model=CompetenceEvaluationResponse)
async def get_evaluation(
    evaluation_id: int,
    current_user: User = Depends(get_current_user),
    service: CompetenceEvaluationService = Depends(get_evaluation_service)
):
    """
    Récupérer une évaluation par ID.
    """
    try:
        evaluation = await service.get_evaluation(evaluation_id, current_user)
        if not evaluation:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation introuvable")
        return evaluation
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{evaluation_id}", response_model=CompetenceEvaluationResponse)
async def update_evaluation(
    evaluation_id: int,
    evaluation_data: CompetenceEvaluationUpdate,
    current_user: User = Depends(get_current_user),
    service: CompetenceEvaluationService = Depends(get_evaluation_service)
):
    """
    Mettre à jour une évaluation.
    Seul l'évaluateur ou la coordinatrice peut modifier.
    """
    try:
        evaluation = await service.update_evaluation(evaluation_id, evaluation_data, current_user)
        if not evaluation:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation introuvable")
        return evaluation
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{evaluation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_evaluation(
    evaluation_id: int,
    current_user: User = Depends(get_current_user),
    service: CompetenceEvaluationService = Depends(get_evaluation_service)
):
    """
    Supprimer une évaluation.
    Seul l'évaluateur ou la coordinatrice peut supprimer.
    """
    try:
        deleted = await service.delete_evaluation(evaluation_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/apprenti/{apprenti_id}/grid", response_model=CompetenceGridResponse)
async def get_apprenti_grid(
    apprenti_id: int,
    semester: Optional[str] = Query(None, description="Filtrer par semestre (S1, S2, etc.)"),
    current_user: User = Depends(get_current_user),
    service: CompetenceEvaluationService = Depends(get_evaluation_service)
):
    """
    Récupérer la grille de compétences complète d'un apprenti.
    Retourne tous les templates avec les évaluations existantes.
    """
    try:
        grid = await service.get_apprenti_grid(apprenti_id, semester, current_user)
        return grid
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
