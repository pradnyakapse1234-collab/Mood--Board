"""Import models so SQLAlchemy registers every table."""

from app.models.board import Board
from app.models.pin import Pin
from app.models.user import User

__all__ = ["User", "Board", "Pin"]
