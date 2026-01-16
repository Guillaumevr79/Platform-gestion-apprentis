"""Schemas pour les documents pedagogiques."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class PedagogicalDocumentBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    file_url: str = Field(..., max_length=1000)
    file_name: str = Field(..., max_length=255)
    file_type: Optional[str] = Field(None, max_length=50)


class PedagogicalDocumentCreate(PedagogicalDocumentBase):
    publish_comment: Optional[str] = Field(None, max_length=2000)
    is_published: bool = True


class PedagogicalDocumentUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    file_url: Optional[str] = Field(None, max_length=1000)
    file_name: Optional[str] = Field(None, max_length=255)
    file_type: Optional[str] = Field(None, max_length=50)
    publish_comment: Optional[str] = Field(None, max_length=2000)
    is_published: Optional[bool] = None


class PedagogicalDocumentResponse(PedagogicalDocumentBase):
    id: int
    publish_comment: Optional[str]
    is_published: bool
    published_at: Optional[datetime]
    created_by: Optional[int]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
