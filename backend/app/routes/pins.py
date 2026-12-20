"""Pin create, note update, and delete."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_owned_board, get_owned_pin
from app.database.session import get_db
from app.models.pin import Pin
from app.models.user import User
from app.schemas.pin import PinCreate, PinNoteUpdate, PinRead

router = APIRouter(tags=["pins"])

DUPLICATE_PIN = "This artwork is already pinned to the board"


@router.post(
    "/boards/{board_id}/pins",
    response_model=PinRead,
    status_code=status.HTTP_201_CREATED,
)
def create_pin(
    board_id: int,
    body: PinCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PinRead:
    board = get_owned_board(board_id, db, current_user)
    existing = db.scalar(
        select(Pin).where(Pin.board_id == board.id, Pin.artwork_id == body.artwork_id)
    )
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=DUPLICATE_PIN)

    pin = Pin(
        board_id=board.id,
        artwork_id=body.artwork_id,
        title=body.title,
        artist=body.artist,
        image_url=body.image_url,
    )
    db.add(pin)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        message = str(getattr(exc, "orig", exc)).lower()
        if "unique" in message or "duplicate" in message:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=DUPLICATE_PIN) from None
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not save pin",
        ) from None
    db.refresh(pin)
    return PinRead.from_pin(pin)


@router.patch("/pins/{pin_id}", response_model=PinRead)
def update_pin_note(
    pin_id: int,
    body: PinNoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PinRead:
    pin = get_owned_pin(pin_id, db, current_user)
    pin.note = body.note
    db.commit()
    db.refresh(pin)
    return PinRead.from_pin(pin)


@router.delete("/pins/{pin_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pin(
    pin_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    pin = get_owned_pin(pin_id, db, current_user)
    db.delete(pin)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
