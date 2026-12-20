import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BoardCard } from '../components/BoardCard';
import { BoardFormModal } from '../components/BoardFormModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AlertIcon, BrandMark, PlusIcon, SearchIcon } from '../components/Icons';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { BoardPayload, BoardSummary } from '../types/api';

export function DashboardPage() {
  const { showToast } = useToast();

  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<BoardSummary | null>(null);
  const [deletingBoard, setDeletingBoard] = useState<BoardSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadBoards = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.boards.list(signal);
      setBoards(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load your mood boards. Please try again.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadBoards(controller.signal);
    return () => controller.abort();
  }, [loadBoards]);

  const handleCreateBoard = async (payload: BoardPayload) => {
    const created = await api.boards.create(payload);
    setBoards((prev) => [
      {
        ...created,
        pin_count: created.pin_count ?? 0,
      },
      ...prev,
    ]);
    setIsCreateOpen(false);
    showToast(`Created board "${created.title}".`, 'success');
  };

  const handleUpdateBoard = async (payload: BoardPayload) => {
    if (!editingBoard) return;
    const updated = await api.boards.update(editingBoard.id, payload);
    setBoards((prev) =>
      prev.map((board) =>
        board.id === editingBoard.id
          ? {
              ...board,
              ...updated,
              pin_count: updated.pin_count ?? board.pin_count ?? 0,
            }
          : board,
      ),
    );
    setEditingBoard(null);
    showToast(`Updated board "${updated.title}".`, 'success');
  };

  const handleConfirmDelete = async () => {
    if (!deletingBoard) return;
    setIsDeleting(true);
    try {
      await api.boards.remove(deletingBoard.id);
      setBoards((prev) => prev.filter((board) => board.id !== deletingBoard.id));
      showToast(`Deleted board "${deletingBoard.title}".`, 'success');
      setDeletingBoard(null);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to delete board.',
        'error',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPins = boards.reduce((sum, board) => sum + (board.pin_count ?? 0), 0);

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="flex flex-col gap-5 border-b border-gallery-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-gallery-accent">
            Personal Gallery
          </p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-gallery-ink sm:text-4xl">
            My Boards
          </h1>
          {!isLoading && !error && (
            <p className="mt-2 text-sm text-gallery-muted">
              {boards.length === 0
                ? 'Start your first collection to organize inspiring artworks.'
                : `${boards.length} ${boards.length === 1 ? 'board' : 'boards'} · ${totalPins} saved ${totalPins === 1 ? 'artwork' : 'artworks'}`}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/discover" className="btn-secondary">
            <SearchIcon className="h-4 w-4" />
            Discover Art
          </Link>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="btn-primary"
          >
            <PlusIcon className="h-4 w-4" />
            New Board
          </button>
        </div>
      </section>

      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label="Loading boards"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card-surface overflow-hidden">
              <div className="h-24 animate-pulse bg-gallery-subtle" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-2/3 animate-pulse rounded bg-gallery-subtle" />
                <div className="h-4 w-full animate-pulse rounded bg-gallery-subtle" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-gallery-subtle" />
                <div className="pt-3">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-gallery-subtle" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card-surface mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gallery-dangerSoft text-gallery-danger">
            <AlertIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-gallery-ink">
            Could not load your boards
          </h2>
          <p className="mt-2 text-sm text-gallery-muted">{error}</p>
          <button type="button" onClick={() => loadBoards()} className="btn-primary mt-6">
            Try again
          </button>
        </div>
      ) : boards.length === 0 ? (
        <div className="card-surface mx-auto max-w-2xl px-6 py-14 text-center sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gallery-accentSoft text-gallery-accent">
            <BrandMark className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-2xl font-semibold text-gallery-ink">
            Your gallery is waiting
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-gallery-muted">
            Create a mood board to gather paintings, prints, and sculptures from the Art
            Institute of Chicago into themed visual collections.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="btn-primary w-full sm:w-auto"
            >
              <PlusIcon className="h-4 w-4" />
              Create your first board
            </button>
            <Link to="/discover" className="btn-secondary w-full sm:w-auto">
              <SearchIcon className="h-4 w-4" />
              Browse artworks
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map((board) => (
            <BoardCard
              key={board.id}
              board={board}
              onEdit={(selected) => setEditingBoard(selected)}
              onDelete={(selected) => setDeletingBoard(selected)}
            />
          ))}
        </div>
      )}

      <BoardFormModal
        isOpen={isCreateOpen}
        mode="create"
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateBoard}
      />

      <BoardFormModal
        isOpen={Boolean(editingBoard)}
        mode="edit"
        board={editingBoard}
        onClose={() => setEditingBoard(null)}
        onSubmit={handleUpdateBoard}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingBoard)}
        onClose={() => !isDeleting && setDeletingBoard(null)}
        onConfirm={handleConfirmDelete}
        title="Delete board?"
        message={
          deletingBoard
            ? `Are you sure you want to permanently delete "${deletingBoard.title}"? All artworks pinned to this board will also be removed.`
            : ''
        }
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete board'}
        isLoading={isDeleting}
      />
    </div>
  );
}
