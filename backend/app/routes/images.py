
"""Artwork image proxy for the Art Institute of Chicago."""

import logging
import re

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from starlette.background import BackgroundTask

logger = logging.getLogger("moodboard")

router = APIRouter(tags=["Artwork Images"])

IMAGE_URL_TEMPLATE = (
    "https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg"
)

IMAGE_ID_PATTERN = re.compile(r"^[0-9a-fA-F-]{36}$")


@router.get("/images/{image_id}")
async def get_artwork_image(image_id: str):
    if not IMAGE_ID_PATTERN.fullmatch(image_id):
        raise HTTPException(status_code=400, detail="Invalid artwork image ID")

    client = httpx.AsyncClient(
        follow_redirects=True,
        timeout=20.0,
    )

    try:
        request = client.build_request(
            "GET",
            IMAGE_URL_TEMPLATE.format(image_id=image_id),
            headers={
                "User-Agent": "MoodBoardBackend/1.0",
                "Referer": "https://www.artic.edu/",
                "AIC-User-Agent": "MoodBoard",
                "Accept": "image/*",
            },
        )

        upstream = await client.send(request, stream=True)

    except httpx.HTTPError:
        await client.aclose()
        logger.warning("Art Institute image request failed")
        raise HTTPException(
            status_code=502,
            detail="Artwork image is temporarily unavailable",
        ) from None

    content_type = upstream.headers.get("content-type", "")

    if upstream.status_code != 200 or not content_type.startswith("image/"):
        logger.warning(
            "Art Institute image returned HTTP %s",
            upstream.status_code,
        )
        await upstream.aclose()
        await client.aclose()
        raise HTTPException(
            status_code=502,
            detail="Artwork image is temporarily unavailable",
        )

    async def stream_image():
        try:
            async for chunk in upstream.aiter_bytes():
                yield chunk
        finally:
            await upstream.aclose()

    return StreamingResponse(
        stream_image(),
        media_type=content_type,
        headers={
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
        },
        background=BackgroundTask(client.aclose),
    )
