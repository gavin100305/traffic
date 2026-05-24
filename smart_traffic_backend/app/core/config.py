"""Application settings loaded from environment variables."""

from pathlib import Path

from pydantic_settings import (
    BaseSettings,
    DotEnvSettingsSource,
    EnvSettingsSource,
    InitSettingsSource,
    PydanticBaseSettingsSource,
    SecretsSettingsSource,
    SettingsConfigDict,
)


ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime configuration for the smart traffic backend."""

    app_name: str
    app_version: str
    debug: bool
    host: str
    port: int
    simulation_tick_interval_ms: int
    max_queue_size: int
    min_green_time_seconds: int
    max_red_time_seconds: int
    default_arrival_rate_normal: float
    default_arrival_rate_rush: float
    default_arrival_rate_night: float
    max_vehicles_per_arrival: int
    vehicles_cleared_per_green_tick: int
    log_level: str
    cors_origins: list[str]

    model_config = SettingsConfigDict(
        env_file=ROOT_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls: type[BaseSettings],
        init_settings: InitSettingsSource,
        env_settings: EnvSettingsSource,
        dotenv_settings: DotEnvSettingsSource,
        file_secret_settings: SecretsSettingsSource,
    ) -> tuple[PydanticBaseSettingsSource, ...]:
        """Prefer the project `.env` file over host-level environment collisions."""
        del settings_cls
        return init_settings, dotenv_settings, env_settings, file_secret_settings


settings = Settings()
