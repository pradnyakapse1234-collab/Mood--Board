import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BoardFormModal } from '../components/BoardFormModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  AlertIcon,
  ArrowLeftIcon,
  BookmarkIcon,
  EditIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons';
import { PinCard } from '../components/PinCard';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { BoardDetail, BoardPayload, Pin } from '../types/api';
import { formatDate } from '../utils/format';

export function BoardDetailPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const numericBoardId = boardId ? Number(boardId) : NaN;
  const isValidId = Number.isInteger(numericBoardId) && numericBoardId > 0;

  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteBoardOpen, setIsDeleteBoardOpen] = useState(false);
  const [isDeletingBoard, setIsDeletingBoard] = useState(false);

  const [removingPin, setRemovingPin] = useState<Pin | null>(null);
  const [isRemovingPin, setIsRemovingPin] = useState(false);

  const loadBoard = useCallback(
    async (signal?: AbortSignal) => {
      if (!isValidId) {
        setError('Invalid board identifier.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const data = await api.boards.get(numericBoardId, signal);
        setBoard(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load this board. Please try again.',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isValidId, numericBoardId],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadBoard(controller.signal);
    return () => controller.abort();
  }, [loadBoard]);

  const handleUpdateBoard = async (payload: BoardPayload) => {
    if (!board) return;
    const updated = await api.boards.update(board.id, payload);
    setBoard((prev) =>
      prev
        ? {
            ...prev,
            title: updated.title,
            description: updated.description,
          }
        : prev,
    );
    setIsEditOpen(false);
    showToast(`Updated board "${updated.title}".`, 'success');
  };

  const handleConfirmDeleteBoard = async () => {
    if (!board) return;
    setIsDeletingBoard(true);
    try {
      await api.boards.remove(board.id);
      showToast(`Deleted board "${board.title}".`, 'success');
      navigate('/boards', { replace: true });
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to delete board.',
        'error',
      );
      setIsDeletingBoard(false);
    }
  };

  const handleSavePinNote = async (pinId: number, note: string) => {
    const updatedPin = await api.pins.updateNote(pinId, { note });
    setBoard((prev) =>
      prev
        ? {
            ...prev,
            pins: prev.pins.map((pin) => (pin.id === pinId ? updatedPin : pin)),
          }
        : prev,
    );
    showToast('Personal note saved.', 'success');
  };

  const handleConfirmRemovePin = async () => {
    if (!removingPin) return;
    setIsRemovingPin(true);
    try {
      await api.pins.remove(removingPin.id);
      setBoard((prev) =>
        prev
          ? {
              ...prev,
              pins: prev.pins.filter((pin) => pin.id !== removingPin.id),
            }
          : prev,
      );
      showToast(`Removed "${removingPin.title}" from this board.`, 'success');
      setRemovingPin(null);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to remove artwork pin.',
        'error',
      );
    } finally {
      setIsRemovingPin(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8 animate-fade-in" aria-busy="true">
        <div className="space-y-3 border-b border-gallery-border pb-7">
          <div className="h-4 w-28 animate-pulse rounded bg-gallery-subtle" />
          <div className="h-9 w-1/2 animate-pulse rounded bg-gallery-subtle" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-gallery-subtle" />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card-surface overflow-hidden">
              <div className="aspect-[4/3] w-full animate-pulse bg-gallery-subtle" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 animate-pulse rounded bg-gallery-subtle" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-gallery-subtle" />
                <div className="h-10 w-full animate-pulse rounded-xl bg-gallery-subtle" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="card-surface mx-auto max-w-xl p-8 text-center animate-fade-in">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gallery-dangerSoft text-gallery-danger">
          <AlertIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-gallery-ink">
          Board unavailable
        </h1>
        <p className="mt-2 text-sm text-gallery-muted">
          {error ?? 'This board could not be found.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/boards" className="btn-secondary">
            <ArrowLeftIcon className="h-4 w-4" />
            Back to My Boards
          </Link>
          {isValidId && (
            <button type="button" onClick={() => loadBoard()} className="btn-primary">
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const createdLabel = formatDate(board.created_at);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-5 border-b border-gallery-border pb-7">
        <Link
          to="/boards"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gallery-muted transition-colors hover:text-gallery-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          My Boards
        </Link>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-gallery-faint">
              <span className="inline-flex items-center gap-1 rounded-full bg-gallery-accentSoft px-2.5 py-1 font-medium text-gallery-accent">
                <BookmarkIcon className="h-3.5 w-3.5" />
                {board.pins.length} {board.pins.length === 1 ? 'pin' : 'pins'}
              </span>
              {createdLabel && <span>Created {createdLabel}</span>}
            </div>

            <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight text-gallery-ink sm:text-4xl">
              {board.title}
            </h1>
            {board.description && board.description.trim() && (
              <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-gallery-muted sm:text-base">
                {board.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to={`/discover?boardId=${board.id}`} className="btn-primary">
              <SearchIcon className="h-4 w-4" />
              Add artworks
            </Link>
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="btn-secondary"
            >
              <EditIcon className="h-4 w-4" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setIsDeleteBoardOpen(true)}
              aria-label="Delete board"
              className="btn-ghost text-gallery-danger hover:bg-gallery-dangerSoft hover:text-gallery-danger"
            >
              <TrashIcon className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {board.pins.length === 0 ? (
        <div className="card-surface mx-auto max-w-2xl px-6 py-14 text-center sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gallery-accentSoft text-gallery-accent">
            <SearchIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-2xl font-semibold text-gallery-ink">
            No artworks pinned yet
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-gallery-muted">
            Discover paintings, prints, and sculptures from the Art Institute of Chicago
            and save your favorites directly to &ldquo;{board.title}&rdquo;.
          </p>
          <Link to={`/discover?boardId=${board.id}`} className="btn-primary mt-7">
            <SearchIcon className="h-4 w-4" />
            Discover artworks
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {board.pins.map((pin) => (
            <PinCard
              key={pin.id}
              pin={pin}
              onSaveNote={handleSavePinNote}
              onRequestRemove={(selected) => setRemovingPin(selected)}
            />
          ))}
        </div>
      )}

      <BoardFormModal
        isOpen={isEditOpen}
        mode="edit"
        board={board}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdateBoard}
      />

      <ConfirmDialog
        isOpen={isDeleteBoardOpen}
        onClose={() => !isDeletingBoard && setIsDeleteBoardOpen(false)}
        onConfirm={handleConfirmDeleteBoard}
        title="Delete board?"
        message={`Are you sure you want to permanently delete "${board.title}"? All ${board.pins.length} pinned ${board.pins.length === 1 ? 'artwork' : 'artworks'} in this board will also be removed.`}
        confirmLabel={isDeletingBoard ? 'Deleting...' : 'Delete board'}
        isLoading={isDeletingBoard}
      />

      <ConfirmDialog
        isOpen={Boolean(removingPin)}
        onClose={() => !isRemovingPin && setRemovingPin(null)}
        onConfirm={handleConfirmRemovePin}
        title="Remove artwork pin?"
        message={
          removingPin
            ? `Remove "${removingPin.title}" from "${board.title}"? Any personal note on this pin will be deleted.`
            : ''
        }
        confirmLabel={isRemovingPin ? 'Removing...' : 'Remove pin'}
        isLoading={isRemovingPin}
      />
    </div>
  );
}
