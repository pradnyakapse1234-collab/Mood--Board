
import { useEffect, useState } from 'react';
import { getArtworkImageUrl } from '../services/api';
import { ImageIcon } from './Icons';

interface ArtworkImageProps {
  src: string;
  alt: string;
  placeholder?: string | null;
  className?: string;
}

export function ArtworkImage({
  src,
  alt,
  placeholder = null,
  className = '',
}: ArtworkImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const safePlaceholder = placeholder?.trim() ? placeholder.trim() : null;
  const imageSrc = src ? getArtworkImageUrl(src) : '';

  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [imageSrc]);

  if (hasError || !imageSrc) {
    if (safePlaceholder) {
      return (
        <div className={`relative overflow-hidden bg-gallery-subtle ${className}`}>
          <img
            src={safePlaceholder}
            alt={alt}
            className="h-full w-full scale-110 object-cover blur-sm"
          />
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gallery-subtle text-gallery-faint ${className}`}
      >
        <ImageIcon className="h-8 w-8 opacity-60" />
        <span className="px-3 text-center text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-gallery-subtle ${className}`}>
      {!isLoaded &&
        (safePlaceholder ? (
          <img
            src={safePlaceholder}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-sm"
          />
        ) : (
          <div
            className="absolute inset-0 animate-pulse bg-gallery-subtle"
            aria-hidden="true"
          />
        ))}
      <img
        src={imageSrc}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`relative h-full w-full object-cover transition-all duration-500 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
