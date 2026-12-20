import { useToast, type ToastType } from '../context/ToastContext';
import { AlertIcon, CheckIcon, CloseIcon } from './Icons';

const STYLE_MAP: Record<ToastType, string> = {
  success: 'border-gallery-sage/30 bg-gallery-sageSoft text-gallery-sage',
  error: 'border-gallery-danger/30 bg-gallery-dangerSoft text-gallery-danger',
  info: 'border-gallery-borderStrong bg-gallery-surface text-gallery-ink',
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-card-hover animate-slide-up ${STYLE_MAP[toast.type]}`}
        >
          <span className="mt-0.5 shrink-0">
            {toast.type === 'success' ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <AlertIcon className="h-4 w-4" />
            )}
          </span>
          <p className="flex-1 leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
