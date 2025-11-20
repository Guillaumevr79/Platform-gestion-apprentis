"""
Schémas Pydantic pour le journal de formation (MA1).
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class JournalBase(BaseModel):
    """Base schema pour le journal"""
    description: str = Field(..., min_length=1, max_length=2000)
    hours: int = Field(..., ge=0, le=24)
    date: datetime = Field(default_factory=datetime.utcnow)
    status: str = Field(default="draft", pattern="^(draft|submitted|validated)$")


class JournalCreate(JournalBase):
    """Schema pour créer un journal"""
    apprenti_id: int


class JournalUpdate(BaseModel):
    """Schema pour mettre à jour un journal"""
    description: Optional[str] = Field(None, min_length=1, max_length=2000)
    hours: Optional[int] = Field(None, ge=0, le=24)
    date: Optional[datetime] = None
    status: Optional[str] = Field(None, pattern="^(draft|submitted|validated)$")


class JournalResponse(JournalBase):
    """Schema de réponse pour un journal"""
    id: int
    apprenti_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class JournalWithComments(JournalResponse):
    """Schema avec commentaires inclus"""
    comments: List['CommentResponse'] = []

    class Config:
        from_attributes = True


# Import pour éviter les références circulaires
from app.schemas.comment import CommentResponse
JournalWithComments.model_rebuild()
