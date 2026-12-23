from fastapi import APIRouter
from app.api.routes.swayam import router as main_router
app_router = APIRouter()



app_router.include_router(
    main_router,
    prefix="/bhu_swayam",
    tags=["swayam"]
)