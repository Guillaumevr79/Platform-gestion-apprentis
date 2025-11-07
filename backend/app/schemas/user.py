from typing import Literal, Optional

from bson import ObjectId
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_serializer
from pydantic_core import core_schema


class PyObjectId(ObjectId):
    @classmethod
    def __get_pydantic_core_schema__(cls, _source, _handler):
        return core_schema.no_info_after_validator_function(
            cls.validate,
            core_schema.union_schema(
                [
                    core_schema.is_instance_schema(ObjectId),
                    core_schema.str_schema(),
                ]
            ),
        )

    @classmethod
    def validate(cls, value):
        if isinstance(value, ObjectId):
            return value
        if isinstance(value, str) and ObjectId.is_valid(value):
            return ObjectId(value)
        raise ValueError("Invalid object id")


class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: Literal["admin", "manager", "learner"] = "learner"


class UserCreate(UserBase):
    password: str


class UserInDB(UserBase):
    model_config = ConfigDict(populate_by_name=True)
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    hashed_password: str

    @field_serializer("id")
    def serialize_id(self, value: PyObjectId) -> str:
        return str(value)


class UserPublic(UserBase):
    model_config = ConfigDict(populate_by_name=True)
    id: str = Field(alias="_id")
