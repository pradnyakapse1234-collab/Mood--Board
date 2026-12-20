import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandMark, CloseIcon, LogOutIcon, MenuIcon, SearchIcon } from './Icons';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-gallery-accentSoft text-gallery-accent'
        : 'text-gallery-muted hover:bg-gallery-subtle hover:text-gallery-ink'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-gallery-border bg-gallery-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            to="/boards"
            className="flex items-center gap-2.5 text-gallery-ink transition-opacity hover:opacity-80"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gallery-ink text-gallery-canvas">
              <BrandMark className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight">
              Atelier
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <NavLink to="/boards" className={navLinkClass}>
              My Boards
            </NavLink>
            <NavLink to="/discover" className={navLinkClass}>
              <SearchIcon className="h-4 w-4" />
              Discover Art
            </NavLink>
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user && (
            <span
              className="max-w-[220px] truncate rounded-full border border-gallery-border bg-gallery-surface px-3 py-1 text-xs font-medium text-gallery-muted"
              title={user.email}
            >
              {user.email}
            </span>
          )}
          <button type="button" onClick={handleLogout} className="btn-ghost text-sm">
            <LogOutIcon className="h-4 w-4" />
            Sign out
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-gallery-muted transition-colors hover:bg-gallery-subtle hover:text-gallery-ink md:hidden"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-gallery-border bg-gallery-surface px-4 pb-4 pt-3 md:hidden animate-fade-in">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <NavLink
              to="/boards"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              My Boards
            </NavLink>
            <NavLink
              to="/discover"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <SearchIcon className="h-4 w-4" />
              Discover Art
            </NavLink>
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-gallery-border pt-3">
            {user && (
              <p className="truncate px-3 text-xs text-gallery-muted">{user.email}</p>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="btn-ghost w-full justify-start"
            >
              <LogOutIcon className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
