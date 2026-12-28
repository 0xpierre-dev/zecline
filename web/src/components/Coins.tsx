type Props = { className?: string };

export function Zec({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="ZEC">
      <circle cx="24" cy="24" r="24" fill="#17130a" />
      <circle cx="24" cy="24" r="18.5" fill="#f4b728" />
      <path d="M16.5 17.5h15v3.2L21.6 30h9.9v3.6h-15v-3.2l9.9-9.3h-9.9zM22.4 13h3.4v5h-3.4zM22.4 33h3.4v5h-3.4z" fill="#17130a" />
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
