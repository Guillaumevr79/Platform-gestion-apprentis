"""
Schémas Pydantic pour les zones de dépôt (CA7).
Système Template/Instance comme les journaux.
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


# ===========================
# Templates (pour les promotions)
# ===========================

class DepositZoneTemplateBase(BaseModel):
    """Base schema pour un template de zone"""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    deposit_type: str = Field(..., pattern="^(journal|deliverable|both)$")
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class DepositZoneTemplateCreate(DepositZoneTemplateBase):
    """Schema pour créer un template de zone"""
    promotion_id: int


class DepositZoneTemplateUpdate(BaseModel):
    """Schema pour mettre à jour un template"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    deposit_type: Optional[str] = Field(None, pattern="^(journal|deliverable|both)$")
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class DepositZoneTemplateResponse(DepositZoneTemplateBase):
    """Schema de réponse pour un template"""
    id: int
    promotion_id: int
    created_by: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ===========================
# Zones individuelles (pour les apprentis)
# ===========================

class DepositZoneBase(BaseModel):
    """Base schema pour une zone individuelle"""
    is_open: bool = Field(default=True)
    closure_message: Optional[str] = Field(None, max_length=500)


class DepositZoneUpdate(BaseModel):
    """Schema pour mettre à jour une zone individuelle"""
    is_open: Optional[bool] = None
    closure_message: Optional[str] = Field(None, max_length=500)


class DepositZoneResponse(DepositZoneBase):
    """Schema de réponse pour une zone individuelle"""
    id: int
    template_id: int
    apprenti_id: int
    last_modified_by: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    # Infos enrichies du template
    template_name: Optional[str] = None
    template_description: Optional[str] = None
    deposit_type: Optional[str] = None

    class Config:
        from_attributes = True


# ===========================
# Opérations groupées
# ===========================

class BulkToggleRequest(BaseModel):
    """Schema pour ouvrir/fermer toutes les zones d'un template"""
    is_open: bool
    closure_message: Optional[str] = Field(None, max_length=500)


class DepositZoneStatus(BaseModel):
    """Schema pour vérifier le statut d'accès"""
    can_submit: bool
    can_modify: bool
    is_open: bool
    message: Optional[str] = None
    zone_name: Optional[str] = None
