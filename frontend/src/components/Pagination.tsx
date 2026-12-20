import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  isDisabled?: boolean;
  onPageChange: (nextPage: number) => void;
}

function getPageNumbers(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];

  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) {
    pages.push('ellipsis');
  }

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (end < totalPages - 1) {
    pages.push('ellipsis');
  }

  pages.push(totalPages);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  total,
  isDisabled = false,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const items = getPageNumbers(page, totalPages);

  return (
    <nav
      aria-label="Search results pagination"
      className="flex flex-col items-center justify-between gap-4 border-t border-gallery-border pt-6 sm:flex-row"
    >
      <p className="text-sm text-gallery-muted">
        Page <span className="font-medium text-gallery-ink">{page}</span> of{' '}
        <span className="font-medium text-gallery-ink">{totalPages}</span>
        {total > 0 && (
          <span className="text-gallery-faint">
            {' '}
            ({total.toLocaleString()} total results)
          </span>
        )}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={isDisabled || page <= 1}
          className="btn-secondary px-3 py-2 text-xs sm:text-sm"
          aria-label="Previous page"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </button>

        {items.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-sm text-gallery-faint"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              disabled={isDisabled}
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
              className={`min-w-[2.25rem] rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                item === page
                  ? 'bg-gallery-ink text-gallery-canvas'
                  : 'border border-transparent text-gallery-muted hover:border-gallery-borderStrong hover:bg-gallery-subtle hover:text-gallery-ink'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={isDisabled || page >= totalPages}
          className="btn-secondary px-3 py-2 text-xs sm:text-sm"
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
