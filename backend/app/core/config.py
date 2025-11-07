from functools import lru_cache
from typing import Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)
    app_name: str = Field(default="SIGL API", alias="APP_NAME")
    api_prefix: str = Field(default="/api", alias="API_PREFIX")
    mongo_uri: str = Field(default="mongodb://mongo:27017/sigl", alias="MONGO_URI")
    jwt_secret_key: str = Field(default="change-me", alias="JWT_SECRET")
    jwt_algorithm: str = Field(default="HS256", alias="JWT_ALGORITHM")
    access_token_expire_minutes: int = Field(default=60, alias="JWT_EXPIRE_MIN")
    admin_email: Optional[str] = Field(default=None, alias="ADMIN_EMAIL")
    admin_password: Optional[str] = Field(default=None, alias="ADMIN_PASSWORD")

@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
