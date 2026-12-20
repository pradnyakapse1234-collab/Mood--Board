import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BoardForm } from '../components/BoardForm';
import { AlertIcon, ArrowLeftIcon } from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { BoardDetail, BoardPayload } from '../types/api';

interface BoardFormPageProps {
  mode: 'create' | 'edit';
}

export function BoardFormPage({ mode }: BoardFormPageProps) {
  const { boardId } = useParams<{ boardId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const numericBoardId = boardId ? Number(boardId) : NaN;
  const isValidId = mode === 'edit' && Number.isInteger(numericBoardId) && numericBoardId > 0;

  const [board, setBoard] = useState<BoardDetail | null>(null);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'edit') return;

    if (!isValidId) {
      setLoadError('Invalid board identifier.');
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const fetchBoard = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await api.boards.get(numericBoardId, controller.signal);
        setBoard(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setLoadError(
          err instanceof ApiError ? err.message : 'Unable to load this board.',
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchBoard();
    return () => controller.abort();
  }, [mode, isValidId, numericBoardId]);

  const handleSubmit = async (payload: BoardPayload) => {
    if (mode === 'create') {
      const created = await api.boards.create(payload);
      showToast(`Created board "${created.title}".`, 'success');
      navigate(`/boards/${created.id}`, { replace: true });
      return;
    }

    if (!isValidId) return;
    const updated = await api.boards.update(numericBoardId, payload);
    showToast(`Updated board "${updated.title}".`, 'success');
    navigate(`/boards/${numericBoardId}`, { replace: true });
  };

  const backPath = mode === 'edit' && isValidId ? `/boards/${numericBoardId}` : '/boards';

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <Link
        to={backPath}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gallery-muted transition-colors hover:text-gallery-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        {mode === 'edit' ? 'Back to board' : 'Back to My Boards'}
      </Link>

      <div className="card-surface p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight text-gallery-ink">
          {mode === 'create' ? 'Create a new board' : 'Edit board'}
        </h1>
        <p className="mt-2 text-sm text-gallery-muted">
          {mode === 'create'
            ? 'Give your collection a title and optional description to start pinning artworks.'
            : 'Update the title and description for your mood board.'}
        </p>

        <div className="mt-7">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10">
              <Spinner size="md" />
              <p className="text-sm text-gallery-muted">Loading board details...</p>
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-gallery-danger/25 bg-gallery-dangerSoft p-5 text-center">
              <AlertIcon className="mx-auto h-6 w-6 text-gallery-danger" />
              <p className="mt-2 text-sm text-gallery-danger">{loadError}</p>
              <Link to="/boards" className="btn-secondary mt-4">
                Return to My Boards
              </Link>
            </div>
          ) : (
            <BoardForm
              initialValues={
                mode === 'edit' && board
                  ? { title: board.title, description: board.description }
                  : undefined
              }
              submitLabel={mode === 'create' ? 'Create board' : 'Save changes'}
              onSubmit={handleSubmit}
              onCancel={() => navigate(backPath)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
