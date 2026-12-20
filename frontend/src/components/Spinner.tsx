interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SpinnerProps['size']>, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-9 w-9 border-[3px]',
};

export function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-gallery-borderStrong border-t-gallery-accent ${SIZE_CLASSES[size]} ${className}`}
    />
  );
}

export function FullPageLoader({ label = 'Loading your gallery...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gallery-canvas px-4">
      <Spinner size="lg" />
      <p className="text-sm text-gallery-muted">{label}</p>
    </div>
  );
}
