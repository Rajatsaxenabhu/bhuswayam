from sqlalchemy import create_engine
from sqlalchemy.orm import scoped_session, sessionmaker

from app.conf.settings import Settings
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
import random
from pathlib import Path

settings = Settings()
DB_URL=settings.DATABASE_CELERY_URL

Path(settings.TEMP_DIR).mkdir(parents=True, exist_ok=True)
Path(settings.STORE_DIR).mkdir(parents=True, exist_ok=True)


write_engine = create_async_engine(
    settings.DATABASE_WRITE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)


read_engines = create_async_engine(
        settings.DATABASE_URL_READ,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
    )


AsyncWriteSessionLocal = async_sessionmaker(
    bind=write_engine,
    expire_on_commit=False
)

def get_read_sessionmaker():
    return async_sessionmaker(bind=read_engines, expire_on_commit=False)


# celery db cionnection
sync_engine=create_engine(
    settings.DATABASE_CELERY_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)

SyncSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=sync_engine)
ScopedSession=scoped_session(SyncSessionLocal)