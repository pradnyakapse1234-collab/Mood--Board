import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArtworkSearchCard } from '../components/ArtworkSearchCard';
import { BoardFormModal } from '../components/BoardFormModal';
import {
  AlertIcon,
  ArrowRightIcon,
  CloseIcon,
  PlusIcon,
  SearchIcon,
} from '../components/Icons';
import { Pagination } from '../components/Pagination';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type {
  ArtworkSearchResponse,
  ArtworkSearchResult,
  BoardPayload,
  BoardSummary,
} from '../types/api';
import { cacheArtworkPlaceholders } from '../utils/imagePlaceholderCache';

const PAGE_LIMIT = 12;
const SUGGESTED_QUERIES = ['Impressionism', 'Landscape', 'Botanical', 'Nocturne', 'Sculpture'];

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const urlQuery = (searchParams.get('q') ?? '').trim();
  const rawPage = Number(searchParams.get('page') ?? '1');
  const urlPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const rawBoardId = Number(searchParams.get('boardId') ?? '');
  const urlBoardId = Number.isInteger(rawBoardId) && rawBoardId > 0 ? rawBoardId : null;

  const [inputQuery, setInputQuery] = useState(urlQuery);
  const [queryError, setQueryError] = useState<string | null>(null);

  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [boardsLoading, setBoardsLoading] = useState(true);
  const [boardsError, setBoardsError] = useState<string | null>(null);
  const [selectedBoardId, setSelectedBoardId] = useState<number | null>(urlBoardId);
  const [isCreateBoardOpen, setIsCreateBoardOpen] = useState(false);

  const [savedArtworkIdsByBoard, setSavedArtworkIdsByBoard] = useState<
    Record<number, number[]>
  >({});
  const [checkingBoardId, setCheckingBoardId] = useState<number | null>(null);
  const [savingArtworkIds, setSavingArtworkIds] = useState<number[]>([]);

  const [searchData, setSearchData] = useState<ArtworkSearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    setInputQuery(urlQuery);
  }, [urlQuery]);

  // Load user's boards for the save target selector
  const loadBoards = useCallback(
    async (signal?: AbortSignal) => {
      setBoardsLoading(true);
      setBoardsError(null);
      try {
        const data = await api.boards.list(signal);
        setBoards(data);
        setSelectedBoardId((current) => {
          if (current && data.some((b) => b.id === current)) {
            return current;
          }
          if (urlBoardId && data.some((b) => b.id === urlBoardId)) {
            return urlBoardId;
          }
          return data.length > 0 ? data[0].id : null;
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setBoardsError(
          err instanceof ApiError ? err.message : 'Unable to load your boards.',
        );
      } finally {
        setBoardsLoading(false);
      }
    },
    [urlBoardId],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadBoards(controller.signal);
    return () => controller.abort();
  }, [loadBoards]);

  // Load saved artwork IDs for the selected board so we can prevent duplicate saves in UI
  useEffect(() => {
    if (!selectedBoardId) return;
    if (savedArtworkIdsByBoard[selectedBoardId]) return;

    const controller = new AbortController();
    let cancelled = false;

    const loadBoardPins = async () => {
      setCheckingBoardId(selectedBoardId);
      try {
        const detail = await api.boards.get(selectedBoardId, controller.signal);
        if (!cancelled) {
          setSavedArtworkIdsByBoard((prev) => ({
            ...prev,
            [selectedBoardId]: detail.pins.map((pin) => pin.artwork_id),
          }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Soft failure: backend still enforces uniqueness on POST /boards/{id}/pins
      } finally {
        if (!cancelled) {
          setCheckingBoardId((current) =>
            current === selectedBoardId ? null : current,
          );
        }
      }
    };

    loadBoardPins();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedBoardId, savedArtworkIdsByBoard]);

  // Run artwork search via backend /search endpoint
  const executeSearch = useCallback(
    async (query: string, page: number, signal?: AbortSignal) => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const data = await api.search.artworks(query, page, PAGE_LIMIT, signal);
        cacheArtworkPlaceholders(data.results);
        setSearchData(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setSearchData(null);
        setSearchError(
          err instanceof ApiError
            ? err.message
            : 'Unable to search artworks right now. Please try again.',
        );
      } finally {
        setIsSearching(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!urlQuery) {
      setSearchData(null);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    executeSearch(urlQuery, urlPage, controller.signal);
    return () => controller.abort();
  }, [urlQuery, urlPage, executeSearch]);

  const updateParams = (next: { q?: string; page?: number; boardId?: number | null }) => {
    const params = new URLSearchParams(searchParams);

    if (next.q !== undefined) {
      if (next.q.trim()) {
        params.set('q', next.q.trim());
      } else {
        params.delete('q');
      }
    }

    if (next.page !== undefined) {
      if (next.page > 1) {
        params.set('page', String(next.page));
      } else {
        params.delete('page');
      }
    }

    if (next.boardId !== undefined) {
      if (next.boardId && next.boardId > 0) {
        params.set('boardId', String(next.boardId));
      } else {
        params.delete('boardId');
      }
    }

    setSearchParams(params);
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = inputQuery.trim();
    if (!trimmed) {
      setQueryError('Enter a keyword, artist, or theme to search.');
      return;
    }
    setQueryError(null);
    updateParams({ q: trimmed, page: 1 });
  };

  const handleSuggestedQuery = (term: string) => {
    setInputQuery(term);
    setQueryError(null);
    updateParams({ q: term, page: 1 });
  };

  const handleClearSearch = () => {
    setInputQuery('');
    setQueryError(null);
    updateParams({ q: '', page: 1 });
  };

  const handleBoardChange = (nextBoardId: number) => {
    setSelectedBoardId(nextBoardId);
    updateParams({ boardId: nextBoardId });
  };

  const handlePageChange = (nextPage: number) => {
    if (!urlQuery || nextPage === urlPage) return;
    updateParams({ page: nextPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateBoard = async (payload: BoardPayload) => {
    const created = await api.boards.create(payload);
    setBoards((prev) => [{ ...created, pin_count: created.pin_count ?? 0 }, ...prev]);
    setSavedArtworkIdsByBoard((prev) => ({ ...prev, [created.id]: [] }));
    setSelectedBoardId(created.id);
    updateParams({ boardId: created.id });
    setIsCreateBoardOpen(false);
    showToast(`Created board "${created.title}".`, 'success');
  };

  const markArtworkSaved = (boardId: number, artworkId: number) => {
    setSavedArtworkIdsByBoard((prev) => {
      const existing = prev[boardId] ?? [];
      if (existing.includes(artworkId)) {
        return prev;
      }
      return {
        ...prev,
        [boardId]: [...existing, artworkId],
      };
    });
  };

  const handleSaveArtwork = async (artwork: ArtworkSearchResult) => {
    if (!selectedBoardId) {
      showToast('Create or select a board before saving artworks.', 'error');
      return;
    }

    const existingIds = savedArtworkIdsByBoard[selectedBoardId] ?? [];
    if (existingIds.includes(artwork.artwork_id)) {
      return;
    }

    const targetBoard = boards.find((b) => b.id === selectedBoardId);
    setSavingArtworkIds((prev) => [...prev, artwork.artwork_id]);

    try {
      await api.pins.create(selectedBoardId, {
        artwork_id: artwork.artwork_id,
        title: artwork.title,
        artist: artwork.artist,
        image_url: artwork.image_url,
      });

      cacheArtworkPlaceholders([artwork]);
      markArtworkSaved(selectedBoardId, artwork.artwork_id);
      setBoards((prev) =>
        prev.map((board) =>
          board.id === selectedBoardId
            ? { ...board, pin_count: (board.pin_count ?? 0) + 1 }
            : board,
        ),
      );
      showToast(
        `Saved "${artwork.title}" to ${targetBoard ? `"${targetBoard.title}"` : 'your board'}.`,
        'success',
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        // Likely duplicate pin rejected by backend
        cacheArtworkPlaceholders([artwork]);
        markArtworkSaved(selectedBoardId, artwork.artwork_id);
        showToast(err.message, 'info');
      } else {
        showToast(
          err instanceof ApiError ? err.message : 'Unable to save artwork.',
          'error',
        );
      }
    } finally {
      setSavingArtworkIds((prev) => prev.filter((id) => id !== artwork.artwork_id));
    }
  };

  const selectedBoard = boards.find((board) => board.id === selectedBoardId) ?? null;
  const savedArtworkSet = useMemo(
    () => new Set(selectedBoardId ? savedArtworkIdsByBoard[selectedBoardId] ?? [] : []),
    [selectedBoardId, savedArtworkIdsByBoard],
  );

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="space-y-6 border-b border-gallery-border pb-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-gallery-accent">
              Art Institute of Chicago
            </p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-gallery-ink sm:text-4xl">
              Discover Artworks
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gallery-muted">
              Search paintings, prints, drawings, and sculptures, then save pieces directly
              to your personal mood boards.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} noValidate className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gallery-faint" />
              <input
                type="search"
                value={inputQuery}
                onChange={(e) => {
                  setInputQuery(e.target.value);
                  if (queryError) setQueryError(null);
                }}
                placeholder="Search by title, artist, style, or subject..."
                aria-label="Search artworks"
                className="input-field py-3 pl-11 pr-10 text-base"
              />
              {inputQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-gallery-faint transition-colors hover:bg-gallery-subtle hover:text-gallery-ink"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              )}
            </div>
            <button type="submit" disabled={isSearching} className="btn-primary px-6 py-3">
              <SearchIcon className="h-4 w-4" />
              Search
            </button>
          </div>

          {queryError && (
            <p role="alert" className="text-sm text-gallery-danger">
              {queryError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-gallery-faint">Try searching:</span>
            {SUGGESTED_QUERIES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleSuggestedQuery(term)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  urlQuery.toLowerCase() === term.toLowerCase()
                    ? 'border-gallery-accent bg-gallery-accentSoft text-gallery-accent'
                    : 'border-gallery-border bg-gallery-surface text-gallery-muted hover:border-gallery-borderStrong hover:text-gallery-ink'
                }`}
              >
                {term}
              </button>
            ))}
          </div>
        </form>

        <div className="flex flex-col gap-3 rounded-2xl border border-gallery-border bg-gallery-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          {boardsLoading ? (
            <p className="text-sm text-gallery-muted">Loading your boards...</p>
          ) : boardsError ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-gallery-danger">
              <AlertIcon className="h-4 w-4 shrink-0" />
              <span>{boardsError}</span>
              <button
                type="button"
                onClick={() => loadBoards()}
                className="font-medium underline"
              >
                Retry
              </button>
            </div>
          ) : boards.length === 0 ? (
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-gallery-ink">
                  You don&apos;t have any boards yet
                </p>
                <p className="text-xs text-gallery-muted">
                  Create a board to start saving artworks from your search results.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateBoardOpen(true)}
                className="btn-primary shrink-0"
              >
                <PlusIcon className="h-4 w-4" />
                Create board
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <label
                  htmlFor="target-board-select"
                  className="shrink-0 text-sm font-medium text-gallery-ink"
                >
                  Save to board:
                </label>
                <select
                  id="target-board-select"
                  value={selectedBoardId ?? ''}
                  onChange={(e) => handleBoardChange(Number(e.target.value))}
                  className="input-field max-w-sm py-2"
                >
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.title} ({board.pin_count ?? 0}{' '}
                      {(board.pin_count ?? 0) === 1 ? 'pin' : 'pins'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateBoardOpen(true)}
                  className="btn-ghost text-xs sm:text-sm"
                >
                  <PlusIcon className="h-4 w-4" />
                  New board
                </button>
                {selectedBoard && (
                  <Link
                    to={`/boards/${selectedBoard.id}`}
                    className="btn-secondary py-2 text-xs sm:text-sm"
                  >
                    View board
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {!urlQuery ? (
        <div className="card-surface mx-auto max-w-2xl px-6 py-16 text-center sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gallery-accentSoft text-gallery-accent">
            <SearchIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-2xl font-semibold text-gallery-ink">
            Begin your discovery
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-gallery-muted">
            Enter a subject, artist name, or movement above to explore thousands of
            artworks from the Art Institute of Chicago collection.
          </p>
        </div>
      ) : isSearching ? (
        <div className="space-y-4" aria-busy="true" aria-label="Searching artworks">
          <div className="h-4 w-48 animate-pulse rounded bg-gallery-subtle" />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="card-surface overflow-hidden">
                <div className="aspect-[4/3] w-full animate-pulse bg-gallery-subtle" />
                <div className="space-y-3 p-4">
                  <div className="h-5 w-4/5 animate-pulse rounded bg-gallery-subtle" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-gallery-subtle" />
                  <div className="h-10 w-full animate-pulse rounded-lg bg-gallery-subtle" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : searchError ? (
        <div className="card-surface mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gallery-dangerSoft text-gallery-danger">
            <AlertIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-gallery-ink">
            Search unavailable
          </h2>
          <p className="mt-2 text-sm text-gallery-muted">{searchError}</p>
          <button
            type="button"
            onClick={() => executeSearch(urlQuery, urlPage)}
            className="btn-primary mt-6"
          >
            Try again
          </button>
        </div>
      ) : searchData && searchData.results.length === 0 ? (
        <div className="card-surface mx-auto max-w-xl p-10 text-center">
          <h2 className="text-2xl font-semibold text-gallery-ink">No artworks found</h2>
          <p className="mt-2 text-sm text-gallery-muted">
            No results matched &ldquo;{urlQuery}&rdquo;. Try a broader keyword, artist
            name, or another theme.
          </p>
          <button
            type="button"
            onClick={handleClearSearch}
            className="btn-secondary mt-6"
          >
            Clear search
          </button>
        </div>
      ) : searchData ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm text-gallery-muted">
              Showing{' '}
              <span className="font-medium text-gallery-ink">
                {searchData.results.length}
              </span>{' '}
              {searchData.results.length === 1 ? 'artwork' : 'artworks'} for{' '}
              <span className="font-medium text-gallery-ink">&ldquo;{urlQuery}&rdquo;</span>
              {searchData.total > 0 && (
                <span className="text-gallery-faint">
                  {' '}
                  · {searchData.total.toLocaleString()} total
                </span>
              )}
            </p>
            {selectedBoard && (
              <p className="text-xs text-gallery-faint">
                Saving into{' '}
                <span className="font-medium text-gallery-ink">
                  {selectedBoard.title}
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {searchData.results.map((artwork) => (
              <ArtworkSearchCard
                key={artwork.artwork_id}
                artwork={artwork}
                hasTargetBoard={Boolean(selectedBoardId)}
                targetBoardTitle={selectedBoard?.title}
                isSaved={savedArtworkSet.has(artwork.artwork_id)}
                isSaving={savingArtworkIds.includes(artwork.artwork_id)}
                isCheckingSaved={
                  Boolean(selectedBoardId) && checkingBoardId === selectedBoardId
                }
                onSave={handleSaveArtwork}
              />
            ))}
          </div>

          <Pagination
            page={searchData.page}
            totalPages={searchData.total_pages}
            total={searchData.total}
            isDisabled={isSearching}
            onPageChange={handlePageChange}
          />
        </div>
      ) : null}

      <BoardFormModal
        isOpen={isCreateBoardOpen}
        mode="create"
        onClose={() => setIsCreateBoardOpen(false)}
        onSubmit={handleCreateBoard}
      />
    </div>
  );
}
