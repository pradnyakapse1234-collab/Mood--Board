"""Authenticated artwork search proxied to the Art Institute of Chicago."""

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.search import ArtworkSearchResponse
from app.services.artwork import search_artworks

router = APIRouter(tags=["search"])


@router.get("/search", response_model=ArtworkSearchResponse)
def search_artwork(
    q: str = Query(min_length=1, max_length=200),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=30),
    _current_user: User = Depends(get_current_user),
) -> ArtworkSearchResponse:
    cleaned = q.strip()
    if not cleaned:
        raise HTTPException(status_code=422, detail="q is required")
    return search_artworks(cleaned, page, limit)
