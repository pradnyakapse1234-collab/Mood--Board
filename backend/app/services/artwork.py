"""Art Institute of Chicago search client and response normalizer."""

import logging

import httpx
from fastapi import HTTPException, status

logger = logging.getLogger("moodboard")

ARTIC_SEARCH_URL = "https://api.artic.edu/api/v1/artworks/search"
IMAGE_URL_TEMPLATE = "https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg"
UPSTREAM_UNAVAILABLE = "Artwork search is temporarily unavailable"
UPSTREAM_UNEXPECTED = "Artwork search returned an unexpected response"


def fetch_artic_search(query: str, page: int, limit: int) -> dict:
    try:
        response = httpx.get(
            ARTIC_SEARCH_URL,
            params={
                "q": query,
                "page": page,
                "limit": limit,
                "fields": "id,title,artist_display,image_id,thumbnail",
            },
            headers={
                "Accept": "application/json",
                "User-Agent": "MoodBoardBackend/1.0",
                "AIC-User-Agent": "MoodBoard",
            },
            timeout=10.0,
        )
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=UPSTREAM_UNAVAILABLE,
        ) from None

    if response.status_code != 200:
        logger.warning("Art Institute search returned HTTP %s", response.status_code)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=UPSTREAM_UNAVAILABLE,
        )

    try:
        payload = response.json()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=UPSTREAM_UNEXPECTED,
        ) from None

    if not isinstance(payload, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=UPSTREAM_UNEXPECTED,
        )
    return payload


def normalize_search_response(payload: dict, page: int, limit: int) -> dict:
    pagination = payload.get("pagination")
    if not isinstance(pagination, dict):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=UPSTREAM_UNEXPECTED)

    total = pagination.get("total")
    total_pages = pagination.get("total_pages")
    if not isinstance(total, int) or not isinstance(total_pages, int):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=UPSTREAM_UNEXPECTED)

    results = []
    data = payload.get("data")
    if data is None:
        data = []
    if not isinstance(data, list):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=UPSTREAM_UNEXPECTED)

    for item in data:
        if not isinstance(item, dict):
            continue
        image_id = item.get("image_id")
        artwork_id = item.get("id")
        if not image_id or not isinstance(artwork_id, int):
            continue
        title = item.get("title")
        if not isinstance(title, str) or not title.strip():
            title = "Untitled"
        artist = item.get("artist_display")
        if not isinstance(artist, str) or not artist.strip():
            artist = None
        else:
            artist = artist.strip()
        thumbnail = item.get("thumbnail")
        image_placeholder = None
        if isinstance(thumbnail, dict):
            lqip = thumbnail.get("lqip")
            if isinstance(lqip, str) and lqip.strip():
                image_placeholder = lqip.strip()
        results.append(
            {
                "artwork_id": artwork_id,
                "title": title.strip(),
                "artist": artist,
                "image_url": IMAGE_URL_TEMPLATE.format(image_id=image_id),
                "image_placeholder": image_placeholder,
            }
        )

    return {
        "results": results,
        "page": page,
        "limit": limit,
        "total": total,
        "total_pages": total_pages,
    }


def search_artworks(query: str, page: int, limit: int) -> dict:
    payload = fetch_artic_search(query, page, limit)
    return normalize_search_response(payload, page, limit)
