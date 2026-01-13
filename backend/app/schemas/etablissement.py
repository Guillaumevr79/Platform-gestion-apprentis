"""
Schémas Pydantic pour les établissements.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class EtablissementBase(BaseModel):
    """Base schema pour un établissement"""
    name: str = Field(..., min_length=1, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    postal_code: Optional[str] = Field(None, max_length=10)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    logo_url: Optional[str] = Field(None, max_length=500)


class EtablissementCreate(EtablissementBase):
    """Schema pour créer un établissement"""
    pass


class EtablissementUpdate(BaseModel):
    """Schema pour mettre à jour un établissement"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    postal_code: Optional[str] = Field(None, max_length=10)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    logo_url: Optional[str] = Field(None, max_length=500)


class EtablissementResponse(EtablissementBase):
    """Schema de réponse pour un établissement"""
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
