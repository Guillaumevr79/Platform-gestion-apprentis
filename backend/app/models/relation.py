from datetime import datetime
from typing import Dict, Any, ClassVar, List
from bson import ObjectId
from pydantic import BaseModel, Field, ConfigDict

class UserRelation(BaseModel):
    """
    Modèle MongoDB pour une relation apprenti-responsable
    (tuteur pédagogique, maître d'apprentissage, RH)
    """
    id: str = Field(default_factory=lambda: str(ObjectId()), alias="_id")
    apprenti_id: str
    responsable_id: str
    relation_type: str  # "tuteur", "maitre", "rh"
    active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Pydantic v2 configuration (remplace `class Config` utilisé en v1)
    model_config = ConfigDict(populate_by_name=True, json_encoders={ObjectId: str})

    # Annotate as ClassVar to avoid Pydantic treating it as a model field (Pydantic v2)
    VALID_TYPES: ClassVar[List[str]] = ["tuteur", "maitre", "rh"]

    @classmethod
    def get_valid_relation_types(cls) -> list[str]:
        return cls.VALID_TYPES

    @classmethod
    def is_valid_relation_type(cls, relation_type: str) -> bool:
        return relation_type in cls.VALID_TYPES

    def to_dict(self) -> Dict[str, Any]:
        """Convertit le modèle en dictionnaire pour MongoDB"""
        return {
            "_id": ObjectId(self.id) if isinstance(self.id, str) else self.id,
            "apprenti_id": ObjectId(self.apprenti_id),
            "responsable_id": ObjectId(self.responsable_id),
            "relation_type": self.relation_type,
            "active": self.active,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "UserRelation":
        """Crée une instance depuis un dictionnaire MongoDB"""
        if "_id" in data:
            data["id"] = str(data.pop("_id"))
        if "apprenti_id" in data:
            data["apprenti_id"] = str(data["apprenti_id"])
        if "responsable_id" in data:
            data["responsable_id"] = str(data["responsable_id"])
        return cls(**data)