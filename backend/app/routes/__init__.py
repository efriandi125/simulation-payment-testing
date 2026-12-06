from fastapi import APIRouter

from app.routes.account_routes import router as account_router
from app.routes.payment_routes import router as payment_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(payment_router)
api_router.include_router(account_router)
