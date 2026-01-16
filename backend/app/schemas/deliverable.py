"""
Schémas Pydantic pour les livrables (MA2).
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


# ===== SCHEMAS POUR DELIVERABLE TEMPLATE =====

class DeliverableTemplateBase(BaseModel):
    """Base schema pour le template de livrable"""
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=2000)
    school_level: str = Field(..., description="Niveau scolaire (Ea1-Ea5)")
    deadline: datetime = Field(..., description="Date limite pour soumettre le livrable")


class DeliverableTemplateCreate(DeliverableTemplateBase):
    """Schema pour créer un template de livrable"""
    promotion_id: int
    etablissement_id: int


class DeliverableTemplateUpdate(BaseModel):
    """Schema pour mettre à jour un template de livrable"""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, min_length=1, max_length=2000)
    school_level: Optional[str] = None
    deadline: Optional[datetime] = None


class DeliverableTemplateResponse(DeliverableTemplateBase):
    """Schema de réponse pour un template de livrable"""
    id: int
    promotion_id: int
    etablissement_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ===== SCHEMAS POUR DELIVERABLE =====

class DeliverableBase(BaseModel):
    """Base schema pour un livrable"""
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)
    file_url: Optional[str] = Field(None, max_length=1000)
    file_name: Optional[str] = Field(None, max_length=255)
    file_type: Optional[str] = Field(None, max_length=50)
    status: str = Field(default="draft", pattern="^(draft|submitted|reviewed|approved|rejected)$")


class DeliverableCreate(DeliverableBase):
    """Schema pour créer un livrable"""
    apprenti_id: int
    template_id: Optional[int] = None  # Optionnel pour compatibilité avec anciens livrables


class DeliverableUpdate(BaseModel):
    """Schema pour mettre à jour un livrable"""
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)
    file_url: Optional[str] = Field(None, max_length=1000)
    file_name: Optional[str] = Field(None, max_length=255)
    file_type: Optional[str] = Field(None, max_length=50)
    status: Optional[str] = Field(None, pattern="^(draft|submitted|reviewed|approved|rejected)$")


class DeliverableResponse(DeliverableBase):
    """Schema de réponse pour un livrable"""
    id: int
    apprenti_id: int
    template_id: Optional[int] = None
    submitted_date: datetime
    reviewed_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    # Champs enrichis du template
    deadline: Optional[datetime] = None
    template_title: Optional[str] = None
    template_description: Optional[str] = None
    can_edit: Optional[bool] = False

    class Config:
        from_attributes = True


class DeliverableWithComments(DeliverableResponse):
    """Schema avec commentaires inclus"""
    comments: List['CommentResponse'] = []

    class Config:
        from_attributes = True


# Import pour éviter les références circulaires
from app.schemas.comment import CommentResponse
DeliverableWithComments.model_rebuild()
