export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatArtist(artist: string | null | undefined): string {
  if (!artist || !artist.trim()) {
    return 'Unknown artist';
  }
  // Art Institute artist_display often includes newline dates; keep full first line clean
  return artist.trim().replace(/\s*\n+\s*/g, ' — ');
}
