export function SpaceIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <circle cx="8.4" cy="10.2" r="4.3" />
      <circle cx="15.6" cy="10.2" r="4.3" opacity="0.72" />
      <circle cx="12" cy="16.1" r="3.3" opacity="0.88" />
    </svg>
  );
}
