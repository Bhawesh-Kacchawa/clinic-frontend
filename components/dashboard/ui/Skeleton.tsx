/** A pulsing placeholder block. Size and shape come from className. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-md bg-slate-200/80 motion-reduce:animate-none ${className}`}
    />
  );
}
