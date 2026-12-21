"""Mood Board API application."""

import logging

import httpx

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.routes.auth import router as auth_router
from app.routes.boards import router as boards_router
from app.routes.pins import router as pins_router
from app.routes.search import router as search_router

logger = logging.getLogger("moodboard")

app = FastAPI(
    title="Mood Board API",
    description="Backend API for the Mood Board application",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(boards_router)
app.include_router(pins_router)
app.include_router(search_router)


def _error_detail(detail: object) -> str:
    if isinstance(detail, str):
        return detail
    return "Request failed"


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
    headers = getattr(exc, "headers", None)
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": _error_detail(exc.detail)},
        headers=headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    messages: list[str] = []
    for error in exc.errors():
        location = [
                str(part)
                for part in error.get("loc", [])
                if part not in {"body", "query", "path"}
            ]
        field = " -> ".join(location)
        message = error.get("msg", "Invalid value")
        messages.append(f"{field}: {message}" if field else message)
    detail = "; ".join(messages) if messages else "Invalid request"
    return JSONResponse(status_code=422, content={"detail": detail})


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"detail": _error_detail(exc.detail)})
    logger.exception("Unhandled server error")
    return JSONResponse(status_code=500, content={"detail": "Unexpected server error"})


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "Mood Board API is running"}


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "healthy"}


@app.get("/debug/image-check")
def check_artwork_image() -> dict:
    image_url = (
        "https://www.artic.edu/iiif/2/"
        "2d484387-2509-5e8e-2c43-22f9981972eb/"
        "full/843,/0/default.jpg"
    )

    try:
        response = httpx.get(
            image_url,
            headers={
                "User-Agent": "MoodBoardBackend/1.0",
                "Referer": "https://www.artic.edu/",
                "AIC-User-Agent": "MoodBoard",
                "Accept": "image/*",
            },
            timeout=15.0,
            follow_redirects=True,
        )

        return {
            "status_code": response.status_code,
            "content_type": response.headers.get("content-type"),
            "image_accessible": (
                response.status_code == 200
                and response.headers.get("content-type", "").startswith("image/")
            ),
        }

    except httpx.HTTPError as exc:
        logger.warning("Image check failed: %s", type(exc).__name__)
        return {
            "image_accessible": False,
            "error": type(exc).__name__,
        }