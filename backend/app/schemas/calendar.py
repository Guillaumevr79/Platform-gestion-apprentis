"""
Schémas Pydantic pour le calendrier école (MA5).
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CalendarEventBase(BaseModel):
    """Base schema pour un événement de calendrier"""
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)
    event_type: str = Field(..., pattern="^(course|exam|absence|holiday|school_period|company_period|meeting)$")
    start_date: datetime
    end_date: datetime
    is_all_day: bool = Field(default=False)
    location: Optional[str] = Field(None, max_length=500)
    meeting_link: Optional[str] = Field(None, max_length=500)


class CalendarEventCreate(CalendarEventBase):
    """Schema pour créer un événement"""
    apprenti_id: Optional[int] = None  # None = événement global
    promotion_id: Optional[int] = None


class CalendarEventUpdate(BaseModel):
    """Schema pour mettre à jour un événement"""
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)
    event_type: Optional[str] = Field(None, pattern="^(course|exam|absence|holiday|school_period|company_period|meeting)$")
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    is_all_day: Optional[bool] = None
    location: Optional[str] = Field(None, max_length=500)
    meeting_link: Optional[str] = Field(None, max_length=500)


class CalendarEventResponse(CalendarEventBase):
    """Schema de réponse pour un événement"""
    id: int
    apprenti_id: Optional[int] = None
    promotion_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CalendarRangeQuery(BaseModel):
    """Schema pour requête par plage de dates"""
    start_date: datetime
    end_date: datetime
    apprenti_id: Optional[int] = None
