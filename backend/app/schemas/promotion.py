"""
Schémas Pydantic pour les promotions.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class PromotionBase(BaseModel):
    """Base schema pour une promotion"""
    name: str = Field(..., min_length=1, max_length=255)
    year: int = Field(..., ge=2000, le=2100)
    description: Optional[str] = Field(None, max_length=1000)


class PromotionCreate(PromotionBase):
    """Schema pour créer une promotion"""
    etablissement_id: int


class PromotionUpdate(BaseModel):
    """Schema pour mettre à jour une promotion"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    year: Optional[int] = Field(None, ge=2000, le=2100)
    description: Optional[str] = Field(None, max_length=1000)
    etablissement_id: Optional[int] = None


class PromotionResponse(PromotionBase):
    """Schema de réponse pour une promotion"""
    id: int
    etablissement_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
