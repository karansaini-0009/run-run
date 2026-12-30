export function DiamondIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <polygon
        points="6,3 18,3 22,9 12,21 2,9"
        fill="#4ee8ff"
        stroke="#e0fbff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polyline points="2,9 22,9" fill="none" stroke="#c8f7ff" strokeWidth="1.2" />
      <polyline points="6,3 9,9 12,21 15,9 18,3" fill="none" stroke="#0c728a" strokeWidth="1.2" />
    </svg>
  );
}
