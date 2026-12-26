import { useEffect, useState } from 'react';

interface CourtImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function CourtImage({ src, alt, className = 'w-full h-full object-cover' }: CourtImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-padel-50 text-padel-700"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 40 28"
          className="w-8 h-6 opacity-70"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="36" height="24" rx="2" />
          <line x1="20" y1="2" x2="20" y2="26" />
          <line x1="2" y1="14" x2="38" y2="14" strokeOpacity="0.45" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
