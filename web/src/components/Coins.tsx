type Props = { className?: string };

export function Zec({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="ZEC">
      <circle cx="24" cy="24" r="24" fill="#f4b728" />
      <circle cx="24" cy="24" r="20.5" fill="none" stroke="#0c0b0a" strokeWidth="1.6" />
      <path d="M16.5 17.5h15v3.2L21.6 30h9.9v3.6h-15v-3.2l9.9-9.3h-9.9zM22.4 13h3.4v5h-3.4zM22.4 33h3.4v5h-3.4z" fill="#0c0b0a" />
    </svg>
  );
}

export function Usdt({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="USDT">
      <circle cx="24" cy="24" r="24" fill="#1a9b82" />
      <path d="M13.5 13.5h21v5.4h-7.7v3.2c5 .3 8.7 1.4 8.7 2.8s-3.7 2.5-8.7 2.8v8.8h-5.6v-8.8c-5-.3-8.7-1.4-8.7-2.8s3.7-2.5 8.7-2.8v-3.2h-7.7z" fill="#fff" />
      <path d="M24 26.4c4.7 0 8.6-.7 9.4-1.5-.7-.7-3.3-1.2-6.6-1.4v1.7h-5.6v-1.7c-3.3.2-5.9.7-6.6 1.4.8.8 4.7 1.5 9.4 1.5z" fill="#1a9b82" />
    </svg>
  );
}

const outline = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function Check({ className }: Props) {
  return (
    <svg viewBox="0 0 12 12" className={className} aria-hidden>
      <path d="M2.5 6.4 5 8.8l4.6-5.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Bolt({ className }: Props) {
  return (
    <svg {...outline} className={className}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
    </svg>
  );
}

export function Shield({ className }: Props) {
  return (
    <svg {...outline} className={className}>
      <path d="M12 3 5 6v5c0 4.6 2.9 8.3 7 10 4.1-1.7 7-5.4 7-10V6z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function Eye({ className }: Props) {
  return (
    <svg {...outline} className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}
