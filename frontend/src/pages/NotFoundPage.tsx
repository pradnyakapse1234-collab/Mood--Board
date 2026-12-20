import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '../components/Icons';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-gallery-accent">
        404
      </p>
      <h1 className="mt-2 font-serif text-4xl font-semibold text-gallery-ink">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-gallery-muted">
        The gallery room you are looking for does not exist or may have been moved.
      </p>
      <Link to="/boards" className="btn-primary mt-7">
        <ArrowLeftIcon className="h-4 w-4" />
        Back to My Boards
      </Link>
    </div>
  );
}
