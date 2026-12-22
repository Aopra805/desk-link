interface IconProps {
  className?: string;
}

export function WindowsMark({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M2 3.5h8.75v7.75H2V3.5zm10.25 0H22v7.75h-9.75V3.5zM2 12.75h8.75v7.75H2v-7.75zm10.25 0H22v7.75h-9.75v-7.75z" />
    </svg>
  );
}

export function AndroidMark({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.53 8.17l1.39-2.41a.45.45 0 00-.16-.62.45.45 0 00-.62.16l-1.42 2.46A8.85 8.85 0 0012 7c-1.36 0-2.64.27-3.72.76L6.86 5.3a.45.45 0 00-.62-.16.45.45 0 00-.16.62l1.39 2.41C5.1 9.48 3.44 11.77 3.12 14.5h17.76c-.32-2.73-1.98-5.02-4.35-6.33zM8.5 12.3a.85.85 0 110-1.7.85.85 0 010 1.7zm7 0a.85.85 0 110-1.7.85.85 0 010 1.7z" />
      <rect x="4" y="16" width="16" height="2.2" rx="1.1" opacity="0.88" />
    </svg>
  );
}

export function FallbackLogoMark({ className = 'h-9 w-9' }: IconProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="7"
        y="7"
        width="16"
        height="16"
        rx="4"
        fill="var(--brand-primary)"
      />
      <rect
        x="17"
        y="17"
        width="16"
        height="16"
        rx="4"
        fill="var(--brand-accent)"
      />
    </svg>
  );
}
