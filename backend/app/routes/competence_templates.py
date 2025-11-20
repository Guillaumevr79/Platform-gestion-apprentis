"""
Routes API pour les templates de compétences.
Phase 2: Gestion par la coordinatrice
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.dependencies.auth import get_current_user
from app.schemas.competence_template import (
    CompetenceTemplateCreate,
    CompetenceTemplateUpdate,
    CompetenceTemplateResponse
)
from app.services.competence_template_service import CompetenceTemplateService
from app.db.sql_models import User

router = APIRouter(prefix="/competences/templates", tags=["competence_templates"])


def get_template_service(request: Request) -> CompetenceTemplateService:
    """Dependency pour obtenir le CompetenceTemplateService"""
    return request.app.state.competence_template_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=CompetenceTemplateResponse)
async def create_template(
    template_data: CompetenceTemplateCreate,
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Créer un template de compétence.
    Réservé à la coordinatrice.
    """
    try:
        template = await service.create_template(template_data, current_user)
        return template
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/", response_model=List[CompetenceTemplateResponse])
async def list_templates(
    active_only: bool = Query(True, description="Filtrer uniquement les templates actifs"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Lister tous les templates de compétences.
    Accessible à tous les utilisateurs authentifiés.
    """
    try:
        templates = await service.list_templates(current_user, active_only, skip, limit)
        return templates
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/categories", response_model=List[str])
async def get_categories(
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Récupérer la liste des catégories suggérées.
    Accessible sans authentification.
    """
    try:
        categories = await service.get_categories()
        return categories
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/by-category/{category}", response_model=List[CompetenceTemplateResponse])
async def list_by_category(
    category: str,
    active_only: bool = Query(True, description="Filtrer uniquement les templates actifs"),
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Lister les templates par catégorie.
    """
    try:
        templates = await service.list_by_category(category, current_user, active_only)
        return templates
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/by-semester/{semester}", response_model=List[CompetenceTemplateResponse])
async def list_by_semester(
    semester: str,
    active_only: bool = Query(True, description="Filtrer uniquement les templates actifs"),
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Lister les templates par semestre (S1, S2, etc.).
    """
    try:
        templates = await service.list_by_semester(semester, current_user, active_only)
        return templates
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{template_id}", response_model=CompetenceTemplateResponse)
async def get_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Récupérer un template par ID.
    """
    try:
        template = await service.get_template(template_id, current_user)
        if not template:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template introuvable")
        return template
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{template_id}", response_model=CompetenceTemplateResponse)
async def update_template(
    template_id: int,
    template_data: CompetenceTemplateUpdate,
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Mettre à jour un template.
    Réservé à la coordinatrice.
    """
    try:
        template = await service.update_template(template_id, template_data, current_user)
        if not template:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template introuvable")
        return template
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    service: CompetenceTemplateService = Depends(get_template_service)
):
    """
    Désactiver un template (soft delete).
    Réservé à la coordinatrice.
    """
    try:
        deleted = await service.delete_template(template_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
