import os
from functools import cached_property

import redis
from fastapi_mail import ConnectionConfig
from pydantic import EmailStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL


def get_db_url(drivername, username, password, host, database, port) -> str:
    return URL.create(
        drivername=drivername,
        username=username,
        password=password,
        host=host,
        database=database,
        port=port,
    ).render_as_string(hide_password=False)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # General
    TZ: str = "Asia/Kolkata"
    ENVIRONMENT: str = "production"
    BASE_URL: str
    ADMIN_EMAIL: EmailStr

    # Postgres (write)
    POSTGRES_DB: str
    POSTGRES_HOST: str
    POSTGRES_PORT: int
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_REPLICATION_USER: str
    POSTGRES_REPLICATION_PASSWORD: str
    PGUSER: str
    PGPASSWORD: str

    # Postgres (read replica)
    POSTGRES_READ_HOST_1: str
    POSTGRES_READ_PORT_1: int

    # Auth
    SECRET_KEY: str
    VERIFY_KEY: str
    ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int
    REFRESH_TOKEN_EXPIRE_DAYS: int
    TURNSTILE_SECRET_KEY: str

    # Redis / Celery
    REDIS_HOST: str
    REDIS_PORT: int
    REDIS_USERNAME: str
    REDIS_PASSWORD: str
    CELERY_BROKER_URL: str
    CELERY_RESULT_BACKEND: str

    # Paths
    BASE_DIR: str
    TEMP_DIR: str
    LOG_DIR: str
    STORE_DIR:str
    DUMMY_CSV:str

    @property
    def DATABASE_WRITE_URL(self) -> str:
        return get_db_url(
            drivername="postgresql+asyncpg",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD,
            host=self.POSTGRES_HOST,
            database=self.POSTGRES_DB,
            port=self.POSTGRES_PORT,
        )

    @property
    def DATABASE_URL_READ(self) -> str:
        return get_db_url(
            drivername="postgresql+asyncpg",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD,
            host=self.POSTGRES_READ_HOST_1,
            database=self.POSTGRES_DB,
            port=self.POSTGRES_READ_PORT_1,
        )

    @property
    def DATABASE_CELERY_URL(self) -> str:
        return get_db_url(
            drivername="postgresql+psycopg2",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD,
            host=self.POSTGRES_HOST,
            database=self.POSTGRES_DB,
            port=self.POSTGRES_PORT,
        )

    @property
    def POSTGIS_URL(self) -> str:
        return get_db_url(
            drivername="postgresql",
            username=self.POSTGRES_USER,
            password=self.POSTGRES_PASSWORD,
            host=self.POSTGRES_HOST,
            database=self.POSTGRES_DB,
            port=self.POSTGRES_PORT,
        )

    @cached_property
    def redis_client(self) -> redis.Redis:
        return redis.Redis(
            host=self.REDIS_HOST,
            port=self.REDIS_PORT,
            password=self.REDIS_PASSWORD,
            username=self.REDIS_USERNAME,
            decode_responses=True,
        )

setting_obj=Settings()