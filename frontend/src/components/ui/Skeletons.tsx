export function CardGridSkeleton({
  count = 6,
  className = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-label="Loading" className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-4 motion-safe:animate-pulse">
          <div className="h-44 rounded-xl bg-slate-100" />
          <div className="mt-4 h-3 w-1/3 rounded bg-slate-100" />
          <div className="mt-2 h-4 w-4/5 rounded bg-slate-100" />
          <div className="mt-5 h-5 w-1/4 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function PanelSkeleton({ className = "h-64" }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`card bg-slate-50 motion-safe:animate-pulse ${className}`}
    />
  );
}
