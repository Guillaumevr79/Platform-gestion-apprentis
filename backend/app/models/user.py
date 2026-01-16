from datetime import datetime
from typing import Dict, Any
from bson import ObjectId
from pydantic import BaseModel, EmailStr, Field, ConfigDict

from app.models.role import UserRole


class User(BaseModel):
    """Modèle MongoDB représentant un utilisateur.

    Ce modèle est utilisé pour représenter les documents stockés dans la
    collection `users`. Il inclut des méthodes de conversion `to_dict` et
    `from_dict` pour faciliter l'interaction avec Motor/MongoDB.

    Champs principaux :
    - email, hashed_password, first_name, last_name, role
    - is_temp_password : indique si l'utilisateur doit changer son mot de passe
      à la première connexion
    """
    id: str = Field(default_factory=lambda: str(ObjectId()), alias="_id")
    email: EmailStr
    hashed_password: str
    first_name: str
    last_name: str
    role: UserRole
    is_temp_password: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Pydantic v2 configuration (remplace `class Config` utilisé en v1)
    model_config = ConfigDict(populate_by_name=True, json_encoders={ObjectId: str})

    def to_dict(self) -> Dict[str, Any]:
        """Convertit l'instance en dictionnaire prêt pour insertion MongoDB.

        Convertit `id` en ObjectId lorsque nécessaire et sérialise le rôle
        en sa valeur string.
        """
        return {
            "_id": ObjectId(self.id) if isinstance(self.id, str) else self.id,
            "email": self.email,
            "hashed_password": self.hashed_password,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "role": self.role.value,
            "is_temp_password": self.is_temp_password,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "User":
        """Crée une instance depuis un document MongoDB.

        Cette méthode s'assure que `_id` est converti en string `id` et
        laisse Pydantic valider les autres champs.
        """
        if "_id" in data:
            data["id"] = str(data.pop("_id"))
        return cls(**data)