"""Pin request and response models."""

from pydantic import BaseModel, Field, field_validator

from app.models.pin import Pin
from app.schemas.common import to_utc_z


class PinCreate(BaseModel):
    artwork_id: int = Field(ge=1)
    title: str = Field(min_length=1, max_length=2000)
    artist: str | None = Field(default=None, max_length=2000)
    image_url: str = Field(min_length=1, max_length=2000)

    @field_validator("title", "image_url")
    @classmethod
    def required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required")
        return cleaned

    @field_validator("artist")
    @classmethod
    def clean_artist(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class PinNoteUpdate(BaseModel):
    note: str | None = Field(max_length=2000)

    @field_validator("note")
    @classmethod
    def clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class PinRead(BaseModel):
    id: int
    artwork_id: int
    title: str
    artist: str | None
    image_url: str
    note: str | None
    created_at: str

    @classmethod
    def from_pin(cls, pin: Pin) -> "PinRead":
        return cls(
            id=pin.id,
            artwork_id=pin.artwork_id,
            title=pin.title,
            artist=pin.artist,
            image_url=pin.image_url,
            note=pin.note,
            created_at=to_utc_z(pin.created_at),
        )
