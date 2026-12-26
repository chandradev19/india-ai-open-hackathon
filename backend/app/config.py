from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Krikbuzz Live API"
    database_url: str = "sqlite:///./krikbuzz.db"

    jwt_secret: str = "krikbuzz-dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"

    openrouter_api_key: str = ""
    openrouter_model: str = "google/gemini-2.0-flash-exp:free"

    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"

    simulator_enabled: bool = True
    simulator_interval_seconds: float = 3.0
    demo_match_id: str = "demo"

    admin_name: str = "Krikbuzz Admin"
    admin_email: str = "admin@krikbuzz.live"
    admin_password: str = "AdminPass123!"

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def normalized_database_url(self) -> str:
        url = (self.database_url or "").strip()
        if not url:
            return "sqlite:///./krikbuzz.db"
        if url.startswith("postgres://"):
            return "postgresql+psycopg2://" + url[len("postgres://") :]
        if url.startswith("postgresql://") and "+psycopg2" not in url and "+asyncpg" not in url:
            return "postgresql+psycopg2://" + url[len("postgresql://") :]
        return url

    @property
    def cors_origin_list(self) -> List[str]:
        raw = self.cors_origins.strip()
        if raw == "*":
            return ["*"]
        return [o.strip() for o in raw.split(",") if o.strip()]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
