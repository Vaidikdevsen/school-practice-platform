import type { ReactNode } from "react";

const paths = {
  study: (<><path d="M5 4h10l4 4v12H5z" /><path d="M15 4v4h4" /><path d="M8 13h8M8 16.5h5" /></>),
  questions: (<><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.7a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6" /><path d="M12 16.8v.2" /></>),
  mock: (<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1" /><path d="M8.5 13l2.2 2.2 4.8-4.7" /></>),
  revision: (<><path d="M5 12a7 7 0 0 1 12-4.9L19 9" /><path d="M19 4v5h-5" /><path d="M19 12a7 7 0 0 1-12 4.9L5 15" /><path d="M5 20v-5h5" /></>),
  results: (<path d="M5 20V10M12 20V4M19 20v-7" />),
  target: (<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="M12 12h.01" /></>),
  flame: (<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.2 1.2.8 1.8 1.5 2C10.4 8.2 11 5.5 12 3z" />),
  play: (<path d="M8 6l10 6-10 6z" />),
  close: (<path d="M6 6l12 12M18 6L6 18" />),
  chevron: (<path d="M9 6l6 6-6 6" />),
  funnel: (<path d="M4 5h16l-6.2 7.4V19l-3.6 1.8v-8.4z" />),
  doubt: (<><path d="M5 5h14v10h-8l-4 4v-4H5z" /><path d="M10.2 8.6a1.9 1.9 0 1 1 2.6 1.7c-.5.3-.8.6-.8 1.2" /><path d="M12 13.2v.1" /></>),
  ai: (<><path d="M11 4l1.8 4.6L17.500 10l-4.700 1.400L11 16l-1.800-4.600L4.500 10l4.700-1.400z" /><path d="M18 15l.8 1.900 1.900.8-1.900.8L18 20.400l-.8-1.900-1.900-.8 1.900-.8z" /></>),
  book: (<><path d="M5 5.500C7.500 4.500 10 4.800 12 6.500c2-1.700 4.500-2 7-1v13c-2.500-1-5-.700-7 1-2-1.700-4.500-2-7-1z" /><path d="M12 6.500v13" /></>),
  megaphone: (<><path d="M4 11v3a1 1 0 0 0 1 1h2l3 4h2l-2-4h2l7 3V6l-7 3H5a1 1 0 0 0-1 2z" /><path d="M19 9.5a3.5 3.5 0 0 1 0 5" /></>),
  sparkle: (<><path d="M12 3l2.2 5.3L19.5 10.5l-5.3 2.2L12 18l-2.2-5.3L4.5 10.5l5.3-2.2z" /><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" /></>),
  upload: (<><path d="M12 16V5" /><path d="M7.5 9.5L12 5l4.5 4.5" /><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" /></>),
  send: (<><path d="M21 4L3 11l7 3 3 7 8-17z" /><path d="M10 14L21 4" /></>),
  users: (<><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="16.5" cy="9.5" r="2.3" /><path d="M15 19a4.5 4.5 0 0 1 5.5-4.3" /></>),
  check: (<path d="M5 12.5l4.5 4.5L19 7.5" />),
  plus: (<path d="M12 5v14M5 12h14" />),
  trophy: (<><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a1 1 0 0 0-1 1c0 2.200 1.500 3.700 4 4M16 6h3a1 1 0 0 1 1 1c0 2.200-1.500 3.700-4 4" /><path d="M12 13v4M8.500 20h7M10 17h4" /></>),
  danger: (<><path d="M12 4.500L3 19.500h18z" /><path d="M12 10v4.500" /><path d="M12 17.200v.1" /></>),
  bolt: (<path d="M13 3L5 13.500h6L10 21l8-10.500h-6z" />),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

export default function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}