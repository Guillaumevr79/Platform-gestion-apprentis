"""
Schémas Pydantic pour les livrables (MA2).
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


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
    submitted_date: datetime
    reviewed_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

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
