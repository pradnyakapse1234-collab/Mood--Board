"""Artwork search response models."""

from pydantic import BaseModel


class ArtworkResult(BaseModel):
    artwork_id: int
    title: str
    artist: str | None
    image_url: str
    image_placeholder: str | None = None


class ArtworkSearchResponse(BaseModel):
    results: list[ArtworkResult]
    page: int
    limit: int
    total: int
    total_pages: int
