from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, validator, ConfigDict
from app.models.relation import UserRelation as UserRelationModel
from app.schemas.user import UserResponse

class UserRelationBase(BaseModel):
    """Schéma de base pour les relations utilisateur"""
    apprenti_id: str
    responsable_id: str
    relation_type: str

    @validator("relation_type")
    def validate_relation_type(cls, v):
        if not UserRelationModel.is_valid_relation_type(v):
            raise ValueError(f"Type de relation invalide. Types valides : {UserRelationModel.get_valid_relation_types()}")
        return v

class UserRelationCreate(UserRelationBase):
    """Schéma pour créer une nouvelle relation"""
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "apprenti_id": "507f1f77bcf86cd799439011",
                "responsable_id": "507f1f77bcf86cd799439012",
                "relation_type": "tuteur",
            }
        }
    )

class UserRelationUpdate(BaseModel):
    """Schéma pour mettre à jour une relation"""
    active: Optional[bool] = None
    model_config = ConfigDict(json_schema_extra={"example": {"active": False}})

class UserRelationResponse(UserRelationBase):
    """Schéma pour la réponse API des relations"""
    id: str
    active: bool
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "id": "507f1f77bcf86cd799439013",
                "apprenti_id": "507f1f77bcf86cd799439011",
                "responsable_id": "507f1f77bcf86cd799439012",
                "relation_type": "tuteur",
                "active": True,
                "created_at": "2025-11-10T12:00:00",
                "updated_at": "2025-11-10T12:00:00",
            }
        }
    )


class UserWithRelationType(BaseModel):
    """Conteneur utilisé pour renvoyer un responsable avec son type de relation."""
    user: UserResponse
    relation_type: str

    model_config = ConfigDict(populate_by_name=True)