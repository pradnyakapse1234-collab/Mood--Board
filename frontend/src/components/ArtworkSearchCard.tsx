import type { ArtworkSearchResult } from '../types/api';
import { formatArtist } from '../utils/format';
import { ArtworkImage } from './ArtworkImage';
import { BookmarkIcon, CheckIcon } from './Icons';
import { Spinner } from './Spinner';

interface ArtworkSearchCardProps {
  artwork: ArtworkSearchResult;
  hasTargetBoard: boolean;
  targetBoardTitle?: string;
  isSaved: boolean;
  isSaving: boolean;
  isCheckingSaved: boolean;
  onSave: (artwork: ArtworkSearchResult) => void;
}

export function ArtworkSearchCard({
  artwork,
  hasTargetBoard,
  targetBoardTitle,
  isSaved,
  isSaving,
  isCheckingSaved,
  onSave,
}: ArtworkSearchCardProps) {
  const artistLabel = formatArtist(artwork.artist);
  const buttonDisabled = !hasTargetBoard || isSaved || isSaving || isCheckingSaved;

  return (
    <article className="card-surface group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-gallery-borderStrong hover:shadow-card-hover">
      <div className="artwork-mat relative p-3 pb-0">
        <div className="relative overflow-hidden rounded-xl border border-gallery-border/70 bg-white">
          <ArtworkImage
            src={artwork.image_url}
            alt={artwork.title}
            placeholder={artwork.image_placeholder}
            className="aspect-[4/3] w-full"
          />
          {isSaved && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-gallery-sage px-2.5 py-1 text-xs font-medium text-white shadow-sm">
              <CheckIcon className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex-1">
          <h3 className="line-clamp-2 font-serif text-lg font-semibold leading-snug text-gallery-ink">
            {artwork.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-gallery-muted">{artistLabel}</p>
        </div>

        <div className="mt-4 pt-3 border-t border-gallery-border">
          <button
            type="button"
            disabled={buttonDisabled}
            onClick={() => onSave(artwork)}
            className={`w-full rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-gallery-accent focus-visible:ring-offset-2 ${
              isSaved
                ? 'cursor-default border border-gallery-sage/30 bg-gallery-sageSoft text-gallery-sage'
                : buttonDisabled
                  ? 'cursor-not-allowed border border-gallery-border bg-gallery-subtle text-gallery-faint'
                  : 'bg-gallery-accent text-white hover:bg-gallery-accentHover'
            }`}
            title={
              !hasTargetBoard
                ? 'Select or create a board first'
                : isSaved && targetBoardTitle
                  ? `Already saved to ${targetBoardTitle}`
                  : targetBoardTitle
                    ? `Save to ${targetBoardTitle}`
                    : 'Save to board'
            }
          >
            {isSaving ? (
              <>
                <Spinner size="sm" className="border-white/40 border-t-white" />
                Saving...
              </>
            ) : isSaved ? (
              <>
                <CheckIcon className="h-4 w-4" />
                Saved to board
              </>
            ) : isCheckingSaved ? (
              <>
                <Spinner size="sm" />
                Checking board...
              </>
            ) : (
              <>
                <BookmarkIcon className="h-4 w-4" />
                {hasTargetBoard ? 'Save to board' : 'Select a board'}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
