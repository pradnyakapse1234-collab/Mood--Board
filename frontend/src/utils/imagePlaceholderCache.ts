const STORAGE_KEY = 'mood_board_image_placeholders';
const MAX_ENTRIES = 200;

type PlaceholderCache = Record<string, string>;

function readCache(): PlaceholderCache {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as PlaceholderCache;
  } catch {
    return {};
  }
}

function writeCache(cache: PlaceholderCache): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

export function cacheArtworkPlaceholders(
  artworks: ReadonlyArray<{ artwork_id: number; image_placeholder?: string | null }>,
): void {
  const entries = artworks
    .map((item) => {
      const placeholder = item.image_placeholder?.trim();
      return placeholder ? ([String(item.artwork_id), placeholder] as const) : null;
    })
    .filter((entry): entry is readonly [string, string] => entry !== null);

  if (entries.length === 0) {
    return;
  }

  const cache = readCache();
  for (const [key, value] of entries) {
    // Refresh insertion order for updated entries
    delete cache[key];
    cache[key] = value;
  }

  const keys = Object.keys(cache);
  if (keys.length > MAX_ENTRIES) {
    const excess = keys.length - MAX_ENTRIES;
    for (let i = 0; i < excess; i++) {
      delete cache[keys[i]];
    }
  }

  writeCache(cache);
}

export function getCachedArtworkPlaceholder(artworkId: number): string | null {
  const cache = readCache();
  const value = cache[String(artworkId)];
  return typeof value === 'string' && value.trim() ? value : null;
}
