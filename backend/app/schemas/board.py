"""Board request and response models."""

from pydantic import BaseModel, Field, field_validator

from app.models.board import Board
from app.schemas.common import to_utc_z
from app.schemas.pin import PinRead


class BoardWrite(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("title")
    @classmethod
    def title_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Title is required")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class BoardSummary(BaseModel):
    id: int
    title: str
    description: str | None
    created_at: str
    pin_count: int


class BoardDetail(BaseModel):
    id: int
    title: str
    description: str | None
    created_at: str
    pins: list[PinRead]


def board_summary(board: Board, pin_count: int) -> BoardSummary:
    return BoardSummary(
        id=board.id,
        title=board.title,
        description=board.description,
        created_at=to_utc_z(board.created_at),
        pin_count=pin_count,
    )


def board_detail(board: Board) -> BoardDetail:
    pins = sorted(board.pins, key=lambda pin: (pin.created_at, pin.id))
    return BoardDetail(
        id=board.id,
        title=board.title,
        description=board.description,
        created_at=to_utc_z(board.created_at),
        pins=[PinRead.from_pin(pin) for pin in pins],
    )
