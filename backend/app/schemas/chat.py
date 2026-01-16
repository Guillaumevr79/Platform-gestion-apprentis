"""Schemas pour la messagerie interne."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class ChatContact(BaseModel):
    id: int
    full_name: str
    email: str
    role: str

    class Config:
        from_attributes = True


class MessageCreate(BaseModel):
    content: Optional[str] = Field(None, max_length=5000)
    file_url: Optional[str] = Field(None, max_length=1000)
    file_name: Optional[str] = Field(None, max_length=255)
    file_type: Optional[str] = Field(None, max_length=50)


class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: Optional[str]
    file_url: Optional[str]
    file_name: Optional[str]
    file_type: Optional[str]
    created_at: Optional[datetime]
    read_at: Optional[datetime]

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: int
    contact: ChatContact
    last_message: Optional[MessageResponse]
    unread_count: int

    class Config:
        from_attributes = True


class UnreadCountResponse(BaseModel):
    unread_count: int
