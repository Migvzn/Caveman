import type { ReactNode } from 'react';

function Svg({ children, size = 22, width = 2 }: { children: ReactNode; size?: number; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

type P = { size?: number };

export const MicIcon = ({ size }: P) => (
  <Svg size={size}>
    <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
    <path d="M19 11a7 7 0 0 1-14 0M12 18v3" />
  </Svg>
);
export const PlusIcon = ({ size }: P) => (
  <Svg size={size} width={2.4}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const CloseIcon = ({ size }: P) => (
  <Svg size={size} width={2.4}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);
export const SlidersIcon = ({ size }: P) => (
  <Svg size={size}>
    <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="12" r="2" />
    <circle cx="17" cy="17" r="2" />
  </Svg>
);
export const HomeIcon = ({ size }: P) => (
  <Svg size={size}>
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h14V10" />
  </Svg>
);
export const CalendarIcon = ({ size }: P) => (
  <Svg size={size}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Svg>
);
export const NoteIcon = ({ size }: P) => (
  <Svg size={size}>
    <path d="M6 3h9l4 4v14H6z" />
    <path d="M14 3v5h5M9 13h7M9 17h5" />
  </Svg>
);
export const ChartIcon = ({ size }: P) => (
  <Svg size={size}>
    <path d="M5 20V11M12 20V5M19 20v-6" />
  </Svg>
);
export const ChevronLeft = ({ size }: P) => (
  <Svg size={size} width={2.4}>
    <path d="M15 6l-6 6 6 6" />
  </Svg>
);
export const ChevronRight = ({ size }: P) => (
  <Svg size={size} width={2.4}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
);
export const FlameIcon = ({ size }: P) => (
  <Svg size={size} width={2.2}>
    <path d="M12 3c.5 3 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5.5.5 1.5 1.5 2.5 2.5 3 .5-2.5 0-5.5 0-8z" />
  </Svg>
);
export const RefreshIcon = ({ size }: P) => (
  <Svg size={size}>
    <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
  </Svg>
);
