"""
Routes pour les défenses et soutenances (phase défense).
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status, Request
from app.dependencies.auth import get_current_user
from app.db.sql_models import User
from app.schemas.defense import (
    DefenseSessionCreate, DefenseSessionUpdate, DefenseSessionResponse,
    DefenseCreate, DefenseUpdate, DefenseResponse,
    JuryCreate, JuryUpdate, JuryResponse,
    DefenseEvaluationCreate, DefenseEvaluationResponse
)
from app.services.defense_service import DefenseService

router = APIRouter(prefix="/defenses", tags=["defenses"])


def get_defense_service(request: Request) -> DefenseService:
    """Dependency pour obtenir le DefenseService"""
    return request.app.state.defense_service


# ============================================================
# Sessions de soutenances
# ============================================================

@router.post("/sessions", status_code=status.HTTP_201_CREATED, response_model=DefenseSessionResponse)
async def create_defense_session(
    session_data: DefenseSessionCreate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Créer une session de soutenance (coordinatrice uniquement)."""
    try:
        return defense_service.create_defense_session(session_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/sessions/{session_id}", response_model=DefenseSessionResponse)
async def get_defense_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Récupérer une session de soutenance."""
    session = defense_service.get_defense_session(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session introuvable")
    return session


@router.get("/sessions", response_model=List[DefenseSessionResponse])
async def list_defense_sessions(
    promotion_id: int = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Lister les sessions de soutenance."""
    return defense_service.list_defense_sessions(promotion_id, skip, limit)


@router.patch("/sessions/{session_id}", response_model=DefenseSessionResponse)
async def update_defense_session(
    session_id: int,
    session_data: DefenseSessionUpdate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Mettre à jour une session de soutenance."""
    try:
        return defense_service.update_defense_session(session_id, session_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


# ============================================================
# Jurys
# ============================================================

@router.post("/juries", status_code=status.HTTP_201_CREATED, response_model=JuryResponse)
async def create_jury(
    jury_data: JuryCreate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Créer un jury (coordinatrice uniquement)."""
    try:
        return defense_service.create_jury(jury_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/juries/{jury_id}", response_model=JuryResponse)
async def get_jury(
    jury_id: int,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Récupérer un jury."""
    jury = defense_service.get_jury(jury_id)
    if not jury:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Jury introuvable")
    return jury


@router.get("/sessions/{session_id}/juries", response_model=List[JuryResponse])
async def list_juries_by_session(
    session_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Lister les jurys d'une session."""
    return defense_service.list_juries_by_session(session_id, skip, limit)


@router.patch("/juries/{jury_id}", response_model=JuryResponse)
async def update_jury(
    jury_id: int,
    jury_data: JuryUpdate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Mettre à jour un jury."""
    try:
        return defense_service.update_jury(jury_id, jury_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


# ============================================================
# Défenses
# ============================================================

@router.post("/", status_code=status.HTTP_201_CREATED, response_model=DefenseResponse)
async def create_defense(
    defense_data: DefenseCreate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Créer une soutenance."""
    try:
        return defense_service.create_defense(defense_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{defense_id}", response_model=DefenseResponse)
async def get_defense(
    defense_id: int,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Récupérer une soutenance."""
    defense = defense_service.get_defense(defense_id)
    if not defense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Soutenance introuvable")
    return defense


@router.get("/sessions/{session_id}/defenses", response_model=List[DefenseResponse])
async def list_defenses_by_session(
    session_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Lister les soutenances d'une session."""
    return defense_service.list_defenses_by_session(session_id, skip, limit)


@router.get("/my-evaluations", response_model=List[DefenseResponse])
async def list_my_defenses_to_evaluate(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Lister les soutenances que je dois évaluer (en tant que juré)."""
    return defense_service.list_my_defenses_to_evaluate(current_user, skip, limit)


@router.patch("/{defense_id}", response_model=DefenseResponse)
async def update_defense(
    defense_id: int,
    defense_data: DefenseUpdate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Mettre à jour une soutenance."""
    try:
        return defense_service.update_defense(defense_id, defense_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


# ============================================================
# Évaluations
# ============================================================

@router.post("/{defense_id}/evaluations", status_code=status.HTTP_201_CREATED, response_model=DefenseEvaluationResponse)
async def create_evaluation(
    defense_id: int,
    evaluation_data: DefenseEvaluationCreate,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Évaluer une soutenance (pour les jurés)."""
    try:
        return defense_service.create_evaluation(defense_id, evaluation_data, current_user)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{defense_id}/evaluations", response_model=List[DefenseEvaluationResponse])
async def get_evaluations(
    defense_id: int,
    current_user: User = Depends(get_current_user),
    defense_service: DefenseService = Depends(get_defense_service)
):
    """Récupérer les évaluations d'une soutenance."""
    return defense_service.get_evaluations_for_defense(defense_id)
