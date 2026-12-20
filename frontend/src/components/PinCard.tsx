import { useState, type FormEvent } from 'react';
import type { Pin } from '../types/api';
import { formatArtist, formatDate } from '../utils/format';
import { getCachedArtworkPlaceholder } from '../utils/imagePlaceholderCache';
import { ArtworkImage } from './ArtworkImage';
import { CheckIcon, EditIcon, NoteIcon, TrashIcon } from './Icons';
import { Spinner } from './Spinner';

interface PinCardProps {
  pin: Pin;
  onSaveNote: (pinId: number, note: string) => Promise<void>;
  onRequestRemove: (pin: Pin) => void;
}

const MAX_NOTE_LENGTH = 500;

export function PinCard({ pin, onSaveNote, onRequestRemove }: PinCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftNote, setDraftNote] = useState(pin.note ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const artistLabel = formatArtist(pin.artist);
  const savedDate = formatDate(pin.created_at);

  const startEditing = () => {
    setDraftNote(pin.note ?? '');
    setNoteError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftNote(pin.note ?? '');
    setNoteError(null);
    setIsEditing(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNoteError(null);

    if (draftNote.length > MAX_NOTE_LENGTH) {
      setNoteError(`Note must be ${MAX_NOTE_LENGTH} characters or fewer.`);
      return;
    }

    setIsSaving(true);
    try {
      await onSaveNote(pin.id, draftNote.trim());
      setIsEditing(false);
    } catch (err) {
      setNoteError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save your note. Please try again.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <article className="card-surface flex flex-col overflow-hidden transition-shadow duration-200 hover:shadow-card-hover">
      <div className="artwork-mat p-3 pb-0">
        <div className="overflow-hidden rounded-xl border border-gallery-border/70 bg-white">
          <ArtworkImage
            src={pin.image_url}
            alt={pin.title}
            placeholder={getCachedArtworkPlaceholder(pin.artwork_id)}
            className="aspect-[4/3] w-full"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-lg font-semibold leading-snug text-gallery-ink">
              {pin.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm text-gallery-muted">{artistLabel}</p>
          </div>

          <button
            type="button"
            onClick={() => onRequestRemove(pin)}
            title="Remove pin from board"
            aria-label={`Remove ${pin.title}`}
            className="shrink-0 rounded-lg p-1.5 text-gallery-faint transition-colors hover:bg-gallery-dangerSoft hover:text-gallery-danger"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 border-t border-gallery-border pt-4">
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`note-input-${pin.id}`}
                  className="text-xs font-medium uppercase tracking-wide text-gallery-muted"
                >
                  Personal note
                </label>
                <span className="text-xs text-gallery-faint">
                  {draftNote.length}/{MAX_NOTE_LENGTH}
                </span>
              </div>
              <textarea
                id={`note-input-${pin.id}`}
                rows={3}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Write why this artwork inspires you..."
                maxLength={MAX_NOTE_LENGTH}
                disabled={isSaving}
                className="input-field resize-y px-3 py-2 text-sm"
                autoFocus
              />
              {noteError && (
                <p role="alert" className="text-xs text-gallery-danger">
                  {noteError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={isSaving}
                  className="btn-ghost px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  {isSaving ? (
                    <Spinner size="sm" className="h-3.5 w-3.5 border-white/40 border-t-white" />
                  ) : (
                    <CheckIcon className="h-3.5 w-3.5" />
                  )}
                  {isSaving ? 'Saving...' : 'Save note'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex h-full flex-col justify-between gap-3">
              {pin.note && pin.note.trim() ? (
                <div className="rounded-xl bg-gallery-subtle/80 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-gallery-muted">
                      <NoteIcon className="h-3.5 w-3.5" />
                      Note
                    </span>
                    <button
                      type="button"
                      onClick={startEditing}
                      className="inline-flex items-center gap-1 text-xs font-medium text-gallery-accent hover:text-gallery-accentHover hover:underline"
                    >
                      <EditIcon className="h-3 w-3" />
                      Edit
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-gallery-ink">
                    {pin.note}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startEditing}
                  className="flex w-full items-center gap-2 rounded-xl border border-dashed border-gallery-borderStrong px-3 py-2.5 text-left text-xs text-gallery-muted transition-colors hover:border-gallery-accent hover:bg-gallery-accentSoft/40 hover:text-gallery-accent"
                >
                  <NoteIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Add a personal note...</span>
                </button>
              )}

              {savedDate && (
                <p className="text-[11px] text-gallery-faint">Pinned {savedDate}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
