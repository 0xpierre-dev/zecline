type Props = { className?: string };

export function Zec({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="ZEC">
      <circle cx="24" cy="24" r="24" fill="#f4b728" />
      <circle cx="24" cy="24" r="20.5" fill="none" stroke="#0c0b0a" strokeWidth="1.6" />
      <path d="M16.5 16h15v3.4l-9.9 9.2h9.9V32h-15v-3.4l9.9-9.2h-9.9zM22.3 11.6h3.4V16h-3.4zM22.3 32h3.4v4.4h-3.4z" fill="#0c0b0a" />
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

export function Near({ className }: Props) {
  return (
    <svg viewBox="0 0 44 44" className={className} role="img" aria-label="NEAR">
      <rect width="44" height="44" rx="11" fill="#00ec97" />
      <path
        transform="translate(10 10)"
        d="M21.443 0c-.89 0-1.714.46-2.18 1.218l-5.017 7.448a.533.533 0 0 0 .792.7l4.938-4.282a.2.2 0 0 1 .334.151v13.41a.2.2 0 0 1-.354.128L5.03.905A2.555 2.555 0 0 0 3.078 0h-.521A2.557 2.557 0 0 0 0 2.557v18.886a2.557 2.557 0 0 0 4.736 1.338l5.017-7.448a.533.533 0 0 0-.792-.7l-4.938 4.283a.2.2 0 0 1-.333-.152V5.352a.2.2 0 0 1 .354-.128l14.924 17.87c.486.574 1.2.905 1.952.906h.521A2.558 2.558 0 0 0 24 21.445V2.557A2.558 2.558 0 0 0 21.443 0Z"
        fill="#0c0b0a"
      />
    </svg>
  );
}

export function GiftCard({ className }: Props) {
  return (
    <svg viewBox="0 0 60 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="gift" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f6c9de" />
          <stop offset="0.35" stopColor="#f9e2b0" />
          <stop offset="0.68" stopColor="#b7ecd0" />
          <stop offset="1" stopColor="#b9c9fb" />
        </linearGradient>
      </defs>
      <rect width="60" height="40" rx="7" fill="url(#gift)" />
      <path d="M0 23h60M41 0v40" stroke="#0c0b0a" strokeOpacity="0.55" strokeWidth="2" />
      <path d="M41 23c-3-8-11-9-10.500-4 .4 3.600 6 4 10.500 4zm0 0c3-8 11-9 10.500-4-.4 3.600-6 4-10.500 4z" fill="none" stroke="#0c0b0a" strokeWidth="2.2" strokeLinejoin="round" />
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
