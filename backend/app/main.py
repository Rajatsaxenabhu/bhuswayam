import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import app_router
from contextlib import asynccontextmanager
from app.conf.redis.redis_async_manager import async_redis_manager
from app.conf.redis.redis_conf import close_redis
from app.conf.logging.applog import logger
from app.middleware.middleware import setup_logging_middleware


@asynccontextmanager
async def lifespan(app: FastAPI):

    logger.info("Starting application...")

    await async_redis_manager.initialize()
    logger.info("Redis ready")

    logger.info(" background task starts")
    yield


    logger.info("Shutting down application...")
    await close_redis() 

app = FastAPI(
    title="BHU swayam certification ", 
    version="0.1",
    lifespan=lifespan
)


setup_logging_middleware(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://app.kalkico.in"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


app.include_router(app_router, prefix="/api")


