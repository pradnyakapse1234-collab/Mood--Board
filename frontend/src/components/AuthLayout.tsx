import type { ReactNode } from 'react';
import { BrandMark } from './Icons';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-gallery-canvas lg:grid-cols-12">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gallery-ink p-12 text-gallery-canvas lg:col-span-5 lg:flex xl:p-16">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gallery-accent/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-16 h-96 w-96 rounded-full bg-[#C9A882]/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gallery-canvas/10 ring-1 ring-gallery-canvas/20">
            <BrandMark className="h-5 w-5 text-gallery-canvas" />
          </span>
          <span className="font-serif text-2xl font-semibold tracking-tight">Atelier</span>
        </div>

        <div className="relative z-10 my-12">
          <div className="mb-10 grid max-w-xs grid-cols-12 gap-3" aria-hidden="true">
            <div className="col-span-7 h-36 rounded-xl border border-white/10 bg-gradient-to-br from-[#9A4A33]/70 via-[#C48163]/50 to-[#3D2B24]/80" />
            <div className="col-span-5 h-36 rounded-xl border border-white/10 bg-gradient-to-br from-[#D9CFC2]/60 to-[#8F8071]/40" />
            <div className="col-span-5 h-28 rounded-xl border border-white/10 bg-gradient-to-br from-[#526B5C]/70 to-[#27382F]/80" />
            <div className="col-span-7 h-28 rounded-xl border border-white/10 bg-gradient-to-br from-[#C4A57B]/55 via-[#8B6B4F]/45 to-[#332B24]/80" />
          </div>

          <h2 className="font-serif text-3xl font-medium leading-tight tracking-tight xl:text-4xl">
            Curate the artworks that move you.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-gallery-canvas/70">
            Search the Art Institute of Chicago collection, compose personal mood boards,
            and capture reflections on every saved piece.
          </p>
        </div>

        <p className="relative z-10 text-xs text-gallery-canvas/50">
          Your private gallery space, thoughtfully organized.
        </p>
      </aside>

      <main className="flex flex-col items-center justify-center px-5 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gallery-ink text-gallery-canvas">
              <BrandMark className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-gallery-ink">
              Atelier
            </span>
          </div>

          <div className="card-surface p-7 sm:p-9">
            <h1 className="text-3xl font-semibold tracking-tight text-gallery-ink">
              {title}
            </h1>
            <p className="mt-2 text-sm text-gallery-muted">{subtitle}</p>
            <div className="mt-7">{children}</div>
          </div>

          <div className="mt-6 text-center text-sm text-gallery-muted">{footer}</div>
        </div>
      </main>
    </div>
  );
}
