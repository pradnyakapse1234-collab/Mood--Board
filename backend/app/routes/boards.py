"""Board CRUD. Every query is limited to the authenticated owner."""

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_owned_board
from app.database.session import get_db
from app.models.board import Board
from app.models.pin import Pin
from app.models.user import User
from app.schemas.board import BoardDetail, BoardSummary, BoardWrite, board_detail, board_summary

router = APIRouter(prefix="/boards", tags=["boards"])


def _pin_counts(db: Session, board_ids: list[int]) -> dict[int, int]:
    if not board_ids:
        return {}
    rows = db.execute(
        select(Pin.board_id, func.count(Pin.id))
        .where(Pin.board_id.in_(board_ids))
        .group_by(Pin.board_id)
    ).all()
    return {board_id: count for board_id, count in rows}


@router.get("", response_model=list[BoardSummary])
def list_boards(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BoardSummary]:
    boards = db.scalars(
        select(Board)
        .where(Board.user_id == current_user.id)
        .order_by(Board.created_at.desc(), Board.id.desc())
    ).all()
    counts = _pin_counts(db, [board.id for board in boards])
    return [board_summary(board, counts.get(board.id, 0)) for board in boards]


@router.post("", response_model=BoardSummary, status_code=status.HTTP_201_CREATED)
def create_board(
    body: BoardWrite,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BoardSummary:
    board = Board(user_id=current_user.id, title=body.title, description=body.description)
    db.add(board)
    db.commit()
    db.refresh(board)
    return board_summary(board, 0)


@router.get("/{board_id}", response_model=BoardDetail)
def get_board(
    board_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BoardDetail:
    board = get_owned_board(board_id, db, current_user, with_pins=True)
    return board_detail(board)


@router.put("/{board_id}", response_model=BoardSummary)
def update_board(
    board_id: int,
    body: BoardWrite,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BoardSummary:
    board = get_owned_board(board_id, db, current_user)
    board.title = body.title
    board.description = body.description
    db.commit()
    db.refresh(board)
    pin_count = db.scalar(select(func.count(Pin.id)).where(Pin.board_id == board.id)) or 0
    return board_summary(board, pin_count)


@router.delete("/{board_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_board(
    board_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    board = get_owned_board(board_id, db, current_user)
    db.delete(board)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
