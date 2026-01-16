"""Routes pour les évaluations."""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.db.sql_models import User
from app.dependencies.auth import get_current_user
from app.services.evaluation_service import EvaluationService
from app.services.notification_service import NotificationService
from app.schemas.evaluation import EvaluationCreate, EvaluationUpdate, EvaluationResponse

router = APIRouter(prefix="/evaluations", tags=["evaluations"])


def get_evaluation_service(db: Session = Depends(get_db)) -> EvaluationService:
    """Dependency pour obtenir le service d'évaluation"""
    return EvaluationService(db)


def get_notification_service(db: Session = Depends(get_db)) -> NotificationService:
    """Dependency pour obtenir le service de notification"""
    return NotificationService(db)


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=EvaluationResponse)
async def create_evaluation(
    evaluation_data: EvaluationCreate,
    current_user: User = Depends(get_current_user),
    evaluation_service: EvaluationService = Depends(get_evaluation_service),
    notification_service: NotificationService = Depends(get_notification_service),
    db: Session = Depends(get_db)
):
    """Créer une évaluation (tuteur pédagogique uniquement)."""
    try:
        evaluation = await evaluation_service.create_evaluation(evaluation_data, current_user)
        
        # Notifier l'apprenti qu'il a reçu une évaluation
        await notification_service.notify_evaluation_received(
            evaluation_data.apprenti_id,
            evaluation.id
        )
        
        return evaluation
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{evaluation_id}", response_model=EvaluationResponse)
async def get_evaluation(
    evaluation_id: int,
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer une évaluation par ID."""
    evaluation = await evaluation_service.get_evaluation(evaluation_id)
    if not evaluation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation non trouvée")
    return evaluation


@router.get("/my-evaluations", response_model=List[EvaluationResponse])
async def get_my_evaluations(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer mes propres évaluations (apprenti uniquement)."""
    return await evaluation_service.get_apprenti_evaluations(current_user.id, skip, limit)


@router.get("/apprenti/{apprenti_id}", response_model=List[EvaluationResponse])
async def get_apprenti_evaluations(
    apprenti_id: int,
    skip: int = 0,
    limit: int = 50,
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer les évaluations d'un apprenti."""
    return await evaluation_service.get_apprenti_evaluations(apprenti_id, skip, limit)


@router.get("/ma/{ma_id}", response_model=List[EvaluationResponse])
async def get_ma_evaluations(
    ma_id: int,
    skip: int = 0,
    limit: int = 50,
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer les évaluations données par un MA."""
    return await evaluation_service.get_ma_evaluations(ma_id, skip, limit)


@router.get("/deliverable/{deliverable_id}", response_model=List[EvaluationResponse])
async def get_deliverable_evaluations(
    deliverable_id: int,
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer les évaluations d'un livrable."""
    return await evaluation_service.get_deliverable_evaluations(deliverable_id)


@router.get("/journal/{journal_id}", response_model=List[EvaluationResponse])
async def get_journal_evaluations(
    journal_id: int,
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer les évaluations d'un journal."""
    return await evaluation_service.get_journal_evaluations(journal_id)


@router.get("/admin/all", response_model=List[EvaluationResponse])
async def get_all_evaluations(
    skip: int = 0,
    limit: int = 100,
    apprenti_id: int = None,
    promotion_id: int = None,
    min_score: int = None,
    max_score: int = None,
    current_user: User = Depends(get_current_user),
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Récupérer toutes les évaluations (coordinatrice/admin uniquement)."""
    if current_user.role not in ["coordinatrice", "admin"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Accès réservé à la coordinatrice")
    return await evaluation_service.get_all_evaluations(skip, limit, apprenti_id, promotion_id, min_score, max_score)


@router.put("/{evaluation_id}", response_model=EvaluationResponse)
async def update_evaluation(
    evaluation_id: int,
    evaluation_data: EvaluationUpdate,
    current_user: User = Depends(get_current_user),
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Mettre à jour une évaluation."""
    try:
        evaluation = await evaluation_service.update_evaluation(evaluation_id, evaluation_data, current_user)
        if not evaluation:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation non trouvée")
        return evaluation
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.delete("/{evaluation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_evaluation(
    evaluation_id: int,
    current_user: User = Depends(get_current_user),
    evaluation_service: EvaluationService = Depends(get_evaluation_service)
):
    """Supprimer une évaluation."""
    try:
        success = await evaluation_service.delete_evaluation(evaluation_id, current_user)
        if not success:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Évaluation non trouvée")
        return JSONResponse(status_code=status.HTTP_204_NO_CONTENT, content={})
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
