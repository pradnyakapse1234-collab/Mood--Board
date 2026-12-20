import { Link } from 'react-router-dom';
import type { BoardSummary } from '../types/api';
import { formatDate } from '../utils/format';
import { ArrowRightIcon, BookmarkIcon, EditIcon, TrashIcon } from './Icons';

interface BoardCardProps {
  board: BoardSummary;
  onEdit: (board: BoardSummary) => void;
  onDelete: (board: BoardSummary) => void;
}

const ACCENT_STRIPES = [
  'from-[#9A4A33]/85 via-[#C48262]/65 to-[#E8D8CC]',
  'from-[#3B5246]/85 via-[#6C8878]/60 to-[#DFE7E1]',
  'from-[#47413D]/85 via-[#8A7D70]/65 to-[#E9E2D9]',
  'from-[#7D5A44]/85 via-[#BC9A7A]/65 to-[#EFE5D8]',
  'from-[#4E5A6C]/85 via-[#8894A5]/60 to-[#E2E6EC]',
];

export function BoardCard({ board, onEdit, onDelete }: BoardCardProps) {
  const stripe = ACCENT_STRIPES[board.id % ACCENT_STRIPES.length];
  const pinCount = board.pin_count ?? 0;
  const createdLabel = formatDate(board.created_at);

  return (
    <article className="card-surface group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-gallery-borderStrong hover:shadow-card-hover">
      <Link
        to={`/boards/${board.id}`}
        className={`relative block h-24 w-full bg-gradient-to-br ${stripe}`}
        aria-label={`Open ${board.title}`}
      >
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.28),transparent_55%)]"
          aria-hidden="true"
        />
        <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-gallery-ink backdrop-blur-sm">
          <BookmarkIcon className="h-3.5 w-3.5 text-gallery-accent" />
          {pinCount} {pinCount === 1 ? 'pin' : 'pins'}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link to={`/boards/${board.id}`} className="block">
          <h3 className="line-clamp-1 font-serif text-xl font-semibold text-gallery-ink transition-colors group-hover:text-gallery-accent">
            {board.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-gallery-muted">
          {board.description && board.description.trim()
            ? board.description
            : 'No description added yet.'}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-gallery-border pt-4">
          <span className="text-xs text-gallery-faint">
            {createdLabel ? `Created ${createdLabel}` : 'Personal board'}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(board)}
              title="Edit board"
              aria-label={`Edit ${board.title}`}
              className="rounded-lg p-1.5 text-gallery-muted transition-colors hover:bg-gallery-subtle hover:text-gallery-ink"
            >
              <EditIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(board)}
              title="Delete board"
              aria-label={`Delete ${board.title}`}
              className="rounded-lg p-1.5 text-gallery-muted transition-colors hover:bg-gallery-dangerSoft hover:text-gallery-danger"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
            <Link
              to={`/boards/${board.id}`}
              aria-label={`View ${board.title}`}
              className="ml-1 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-gallery-accent transition-colors hover:bg-gallery-accentSoft"
            >
              Open
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
