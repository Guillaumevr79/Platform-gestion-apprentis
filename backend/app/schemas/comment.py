"""
Schémas Pydantic pour les commentaires (MA3).
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CommentBase(BaseModel):
    """Base schema pour un commentaire"""
    content: str = Field(..., min_length=1, max_length=2000)


class CommentCreate(CommentBase):
    """Schema pour créer un commentaire"""
    journal_id: Optional[int] = None
    deliverable_id: Optional[int] = None

    class Config:
        # Au moins un des deux doit être fourni
        @staticmethod
        def validate_target(values):
            if not values.get('journal_id') and not values.get('deliverable_id'):
                raise ValueError('Au moins journal_id ou deliverable_id doit être fourni')
            return values


class CommentUpdate(BaseModel):
    """Schema pour mettre à jour un commentaire"""
    content: str = Field(..., min_length=1, max_length=2000)


class CommentResponse(CommentBase):
    """Schema de réponse pour un commentaire"""
    id: int
    author_id: int
    journal_id: Optional[int] = None
    deliverable_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
