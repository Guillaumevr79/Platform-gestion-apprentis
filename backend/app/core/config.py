from functools import lru_cache
from typing import Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False, extra="ignore")
    app_name: str = Field(default="SIGL API", alias="APP_NAME")
    api_prefix: str = Field(default="/api", alias="API_PREFIX")
    mongo_uri: str = Field(default="mongodb://mongo:27017/sigl", alias="MONGO_URI")
    database_url: Optional[str] = Field(default=None, alias="DATABASE_URL")
    jwt_secret_key: str = Field(default="change-me", alias="JWT_SECRET")
    jwt_algorithm: str = Field(default="HS256", alias="JWT_ALGORITHM")
    access_token_expire_minutes: int = Field(default=60, alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    frontend_url: str = Field(default="http://localhost:5173", alias="FRONTEND_URL")
    admin_email: Optional[str] = Field(default=None, alias="ADMIN_EMAIL")
    admin_password: Optional[str] = Field(default=None, alias="ADMIN_PASSWORD")
    # SMTP configuration
    smtp_host: Optional[str] = Field(default=None, alias="SMTP_HOST")
    smtp_port: Optional[int] = Field(default=587, alias="SMTP_PORT")
    smtp_user: Optional[str] = Field(default=None, alias="SMTP_USER")
    smtp_password: Optional[str] = Field(default=None, alias="SMTP_PASSWORD")
    smtp_from: Optional[str] = Field(default=None, alias="SMTP_FROM")
    smtp_use_tls: bool = Field(default=True, alias="SMTP_USE_TLS")
    smtp_disabled: bool = Field(default=False, alias="SMTP_DISABLED")
    # Static/media settings (allow configuration from .env)
    media_root: Optional[str] = Field(default="storage/uploads", alias="MEDIA_ROOT")
    media_url: Optional[str] = Field(default="/uploads", alias="MEDIA_URL")
    public_base_url: Optional[str] = Field(default="http://localhost:8000", alias="PUBLIC_BASE_URL")

@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
