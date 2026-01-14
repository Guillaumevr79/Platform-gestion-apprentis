from typing import Optional
from datetime import datetime

from pydantic import BaseModel, validator, ConfigDict
from app.models.role import UserRole

class UserBase(BaseModel):
    """Schéma de base pour les utilisateurs"""
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: UserRole

    @validator("email")
    def validate_email(cls, v):
        """Validate email format, allowing .local domains for development"""
        import re
        if not v or not isinstance(v, str):
            raise ValueError("Email must be a non-empty string")
        v = v.strip().lower()
        # Basic email validation that allows .local domains
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9]+$'
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v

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
    etablissement_id: Optional[int] = None
    promotion_id: Optional[int] = None

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "email": "jean.dupont@example.com",
                "first_name": "Jean",
                "last_name": "Dupont",
                "role": "apprenti",
                "etablissement_id": 1,
                "promotion_id": 2
            }
        }
    )


class UserInDB(UserBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str
    hashed_password: str


class UserPublic(UserBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str
    etablissement_id: Optional[int] = None
    promotion_id: Optional[int] = None
    # Indique si l'utilisateur se connecte avec un mot de passe temporaire
    # (doit forcer le changement au premier login)
    is_temp_password: Optional[bool] = False
    is_active: Optional[bool] = True
    last_login: Optional[datetime] = None
    # Champs de profil détaillé (ajoutés par PROJ-10)
    full_name: Optional[str] = None
    phone: Optional[str] = None
    civility: Optional[str] = None
    birthDate: Optional[str] = None
    nationality: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postalCode: Optional[str] = None
    socialSecurityNumber: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class UserUpdate(BaseModel):
    """Schéma pour mettre à jour les informations d'un utilisateur"""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None
    etablissement_id: Optional[int] = None
    promotion_id: Optional[int] = None
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "first_name": "Jean",
                "last_name": "Dupont",
                "phone": "+33612345678",
                "is_active": True,
                "etablissement_id": 1,
                "promotion_id": 2
            }
        }
    )


class UserResponse(UserPublic):
    """Schéma de réponse pour les routes utilisateurs.

    Fournit un helper `from_orm` compatible Pydantic v1/v2 pour permettre aux
    routes d'appeler `UserResponse.from_orm(...)` indépendamment de la
    représentation (dict, modèle utilitaire ou objet ORM).
    """
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    @classmethod
    def from_orm(cls, obj):
        # Handle SQLAchemy models with integer IDs
        if hasattr(obj, '__dict__'):
            data = obj.__dict__.copy()
            # Convert integer ID to string for Pydantic
            if 'id' in data and isinstance(data['id'], int):
                data['id'] = str(data['id'])
            # Remove SQLAlchemy internal attributes
            data.pop('_sa_instance_state', None)
        elif isinstance(obj, dict):
            data = obj.copy()
            if 'id' in data and isinstance(data['id'], int):
                data['id'] = str(data['id'])
        else:
            data = obj

        # Prioritize Pydantic v2 model_validate when available.
        try:
            return cls.model_validate(data)
        except Exception:
            # Fallback to parse_obj for broader compatibility
            return cls.parse_obj(data)
