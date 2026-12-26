from fastapi import APIRouter
from app.api.routes.swayam import router as main_router
from app.api.routes import celery_task
app_router = APIRouter()



app_router.include_router(
    main_router,
    prefix="/bhu_swayam",
    tags=["swayam"]
)

app_router.include_router(
    celery_task.router,
    prefix="/tasks",
    tags=["Celery Tasks Routes"]
)
