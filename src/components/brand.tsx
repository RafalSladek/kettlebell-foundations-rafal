export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-secondary" />
      <path
        d="M22 26c-3-9 3-15 10-15s13 6 10 15"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-primary"
      />
      <circle cx="32" cy="38" r="15" className="fill-primary" />
    </svg>
  );
}
