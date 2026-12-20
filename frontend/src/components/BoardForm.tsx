import { useEffect, useState, type FormEvent } from 'react';
import type { BoardPayload } from '../types/api';
import { AlertIcon } from './Icons';
import { Spinner } from './Spinner';

interface BoardFormProps {
  initialValues?: {
    title: string;
    description: string | null;
  };
  submitLabel: string;
  cancelLabel?: string;
  onSubmit: (payload: BoardPayload) => Promise<void>;
  onCancel: () => void;
  externalError?: string | null;
}

const MAX_TITLE_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;

export function BoardForm({
  initialValues,
  submitLabel,
  cancelLabel = 'Cancel',
  onSubmit,
  onCancel,
  externalError = null,
}: BoardFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setTitle(initialValues?.title ?? '');
    setDescription(initialValues?.description ?? '');
    setValidationError(null);
  }, [initialValues?.title, initialValues?.description]);

  const errorMessage = validationError ?? externalError;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (!trimmedTitle) {
      setValidationError('Board title is required.');
      return;
    }

    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setValidationError(`Board title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }

    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      setValidationError(
        `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: trimmedTitle,
        description: trimmedDescription,
      });
    } catch (err) {
      if (err instanceof Error && err.message) {
        setValidationError(err.message);
      } else {
        setValidationError('Unable to save board. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-gallery-danger/25 bg-gallery-dangerSoft px-3.5 py-3 text-sm text-gallery-danger"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label htmlFor="board-title" className="text-sm font-medium text-gallery-ink">
            Title <span className="text-gallery-accent">*</span>
          </label>
          <span className="text-xs text-gallery-faint">
            {title.length}/{MAX_TITLE_LENGTH}
          </span>
        </div>
        <input
          id="board-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Warm Autumn Palettes"
          maxLength={MAX_TITLE_LENGTH}
          disabled={isSubmitting}
          className="input-field"
          autoFocus
          required
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor="board-description"
            className="text-sm font-medium text-gallery-ink"
          >
            Description
          </label>
          <span className="text-xs text-gallery-faint">
            {description.length}/{MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
        <textarea
          id="board-description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the mood, theme, or inspiration behind this board..."
          maxLength={MAX_DESCRIPTION_LENGTH}
          disabled={isSubmitting}
          className="input-field resize-y"
        />
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="btn-secondary"
        >
          {cancelLabel}
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting && <Spinner size="sm" className="border-white/40 border-t-white" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
