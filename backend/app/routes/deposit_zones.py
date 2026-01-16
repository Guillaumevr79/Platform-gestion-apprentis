"""
Routes pour la gestion des zones de dépôt (CA7).
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from app.dependencies.auth import get_current_user
from app.schemas.deposit_zone import (
    DepositZoneTemplateCreate,
    DepositZoneTemplateUpdate,
    DepositZoneTemplateResponse,
    DepositZoneUpdate,
    DepositZoneResponse,
    BulkToggleRequest,
    DepositZoneStatus
)
from app.services.deposit_zone_service import DepositZoneService
from app.db.sql_models import User

router = APIRouter()


def get_deposit_zone_service(request: Request) -> DepositZoneService:
    return request.app.state.deposit_zone_service


@router.get("/deposit-zones/my-zones", response_model=List[DepositZoneResponse])
async def get_my_deposit_zones(
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """Retourne toutes les zones de dépôt de l'utilisateur connecté (apprenti)."""
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        zones = service.zone_repo.list_by_apprenti(current_user.id)
        return [service._enrich_zone_with_template(z) for z in zones]
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.post("/deposit-zone-templates", status_code=status.HTTP_201_CREATED, response_model=DepositZoneTemplateResponse)
async def create_deposit_zone_template(
    template_data: DepositZoneTemplateCreate,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """Créer un template de zone et ses zones individuelles (coordinatrice)."""
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        template = await service.create_template(template_data, current_user)
        return template
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/deposit-zone-templates", response_model=List[DepositZoneTemplateResponse])
async def list_deposit_zone_templates(
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        templates = await service.list_templates(current_user)
        return templates
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        import traceback
        print(f"ERROR in list_deposit_zone_templates: {traceback.format_exc()}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/deposit-zone-templates/{template_id}", response_model=DepositZoneTemplateResponse)
async def get_deposit_zone_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        template = await service.get_template(template_id, current_user)
        if not template:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template introuvable")
        return template
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/deposit-zone-templates/{template_id}", response_model=DepositZoneTemplateResponse)
async def update_deposit_zone_template(
    template_id: int,
    template_data: DepositZoneTemplateUpdate,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        updated = await service.update_template(template_id, template_data, current_user)
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template introuvable")
        return updated
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/deposit-zone-templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_deposit_zone_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        deleted = await service.delete_template(template_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.post("/deposit-zone-templates/{template_id}/toggle-all")
async def toggle_all_zones(
    template_id: int,
    toggle_data: BulkToggleRequest,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        count = await service.toggle_all_zones(template_id, toggle_data, current_user)
        return {"updated_count": count}
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/deposit-zone-templates/{template_id}/zones", response_model=List[DepositZoneResponse])
async def list_zones_by_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        zones = await service.list_zones_by_template(template_id, current_user)
        return zones
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/deposit-zones/{zone_id}", response_model=DepositZoneResponse)
async def get_deposit_zone(
    zone_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        zone = await service.get_zone(zone_id, current_user)
        if not zone:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Zone introuvable")
        return zone
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/deposit-zones/{zone_id}", response_model=DepositZoneResponse)
async def update_deposit_zone(
    zone_id: int,
    zone_data: DepositZoneUpdate,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        updated = await service.update_zone(zone_id, zone_data, current_user)
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Zone introuvable")
        return updated
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.post("/deposit-zones/{zone_id}/toggle", response_model=DepositZoneResponse)
async def toggle_deposit_zone(
    zone_id: int,
    toggle_data: BulkToggleRequest,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        zone = await service.toggle_zone(zone_id, toggle_data.is_open, toggle_data.closure_message, current_user)
        if not zone:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Zone introuvable")
        return zone
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


# Endpoint pour les apprentis: vérifier l'accès à un type de dépôt
@router.get("/deposit-zones/status", response_model=DepositZoneStatus)
async def get_deposit_status(
    deposit_type: str,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    try:
        service: DepositZoneService = get_deposit_zone_service(request)
        status_obj = await service.check_deposit_access(current_user, deposit_type)
        return status_obj
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
