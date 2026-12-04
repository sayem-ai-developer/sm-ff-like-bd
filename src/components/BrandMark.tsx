import React, { useId } from 'react';

export function BrandMark({ className = 'w-8 h-8' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `${uid}-bg`;
  const sheenId = `${uid}-sheen`;
  const rimId = `${uid}-rim`;
  const emblemId = `${uid}-emblem`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F87171" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#DC2626" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#991B1B" stopOpacity="0.94" />
        </linearGradient>
        <linearGradient id={sheenId} x1="10" y1="4" x2="46" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={rimId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.48" />
        </linearGradient>
        <linearGradient id={emblemId} x1="20" y1="22" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor="#FEE2E2" stopOpacity="0.94" />
        </linearGradient>
      </defs>

      <rect x="3" y="3" width="58" height="58" rx="18" fill={`url(#${bgId})`} />

      <path
        d="M21 3.8H43C52.5 3.8 60.2 11.5 60.2 21V24.5C46 19.5 25 22.5 3.8 31.5V21C3.8 11.5 11.5 3.8 21 3.8Z"
        fill={`url(#${sheenId})`}
      />

      <rect
        x="3.9"
        y="3.9"
        width="56.2"
        height="56.2"
        rx="17.1"
        stroke={`url(#${rimId})`}
        strokeWidth="1.8"
      />

      <path
        d="M32 11.5L51.5 24.5L32 52.5L12.5 24.5L32 11.5Z"
        fill="#FFFFFF"
        fillOpacity="0.12"
        stroke="#FFFFFF"
        strokeOpacity="0.42"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      <rect x="19.5" y="30" width="5" height="12.5" rx="2" fill={`url(#${emblemId})`} />
      <path
        d="M27 30.2V40.8C27 41.8 27.8 42.5 28.8 42.5H38.5C39.8 42.5 41 41.7 41.4 40.4L43.4 33.8C43.9 32.1 42.7 30.4 40.9 30.4H35.6L36.6 25.5C36.9 24.1 36.1 22.8 34.8 22.4C33.9 22.1 33 22.5 32.4 23.2L27.5 29C27.2 29.4 27 29.8 27 30.2Z"
        fill={`url(#${emblemId})`}
      />

      <path
        d="M47 13L48.1 15.6L50.7 16.7L48.1 17.8L47 20.4L45.9 17.8L43.3 16.7L45.9 15.6L47 13Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export function GoogleLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}
