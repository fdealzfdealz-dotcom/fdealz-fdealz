import Link from "next/link";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/brand/fdealz-mark.png"
        alt=""
        width={256}
        height={256}
        className="h-14 w-14"
      />
      <h2 className="mt-4 text-lg font-bold text-slate-900">{title}</h2>
      {description && (
        <p className="mt-1 max-w-md text-sm leading-relaxed [overflow-wrap:anywhere] text-slate-600">
          {description}
        </p>
      )}
      {actionLabel && actionHref && (
        <Link href={actionHref} className="btn-primary mt-5">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
