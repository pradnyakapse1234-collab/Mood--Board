import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-gallery-canvas">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-gallery-border bg-gallery-canvas">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-gallery-faint sm:flex-row sm:px-6 lg:px-8">
          <p>Atelier — Personal Art Mood Boards</p>
          <p>Artwork discovery powered by the Art Institute of Chicago</p>
        </div>
      </footer>
    </div>
  );
}
