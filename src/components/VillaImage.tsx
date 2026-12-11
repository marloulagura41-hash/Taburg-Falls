import React, { useState } from 'react';

interface VillaImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export const VillaImage: React.FC<VillaImageProps> = ({
  src,
  alt,
  title,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`bg-gradient-to-br from-[#232D22] via-[#1A2219] to-[#121712] flex flex-col items-center justify-center text-[#E8E6DF] p-6 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          className="opacity-60 mb-2"
          aria-hidden="true"
        >
          <path d="M3 20h18M5 20V8l7-5 7 5v12M9 20v-6h6v6" />
        </svg>
        {title && (
          <span className="font-display text-lg tracking-wide text-center opacity-80">
            {title}
          </span>
        )}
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
      loading="lazy"
    />
  );
};
