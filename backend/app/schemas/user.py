from typing import Optional
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, validator, ConfigDict
from app.models.role import UserRole

class UserBase(BaseModel):
    """Schéma de base pour les utilisateurs"""
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole

    @validator("role")
    def validate_role(cls, v):
        if not isinstance(v, UserRole):
            try:
                return UserRole(v)
            except ValueError:
                raise ValueError(f"Role invalide. Valeurs possibles : {[r.value for r in UserRole]}")
        return v

class UserCreate(UserBase):
    """Schéma pour la création d'un utilisateur par la coordinatrice"""
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "email": "jean.dupont@example.com",
                "first_name": "Jean",
                "last_name": "Dupont",
                "role": "apprenti",
            }
        }
    )


class UserInDB(UserBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str = Field(alias="_id")
    hashed_password: str


class UserPublic(UserBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str = Field(alias="_id")


class UserResponse(UserPublic):
    """Schéma de réponse pour les routes utilisateurs.

    Fournit un helper `from_orm` compatible Pydantic v1/v2 pour permettre aux
    routes d'appeler `UserResponse.from_orm(...)` indépendamment de la
    représentation (dict, modèle utilitaire ou objet ORM).
    """
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    @classmethod
    def from_orm(cls, obj):
        # Prioritize Pydantic v2 model_validate when available.
        try:
            # model_validate accepte objets d'attributs si `from_attributes=True`
            return cls.model_validate(obj)
        except Exception:
            # Fallbacks: try to convert via to_dict or dict, then parse
            try:
                data = obj.to_dict() if hasattr(obj, "to_dict") else (obj if isinstance(obj, dict) else obj.__dict__)
            except Exception:
                data = obj
            # Try model_validate then parse_obj for broader compatibility
            try:
                return cls.model_validate(data)
            except Exception:
                return cls.parse_obj(data)
