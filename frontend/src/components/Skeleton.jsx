export function Skeleton({ className = '', style }) {
  return <div className={`skeleton ${className}`} style={style} />;
}

export function SkeletonCard({ lines = 3, height }) {
  if (height) return <div className="skeleton rounded-3xl" style={{ height }} />;
  return (
    <div className="card space-y-3">
      <Skeleton className="h-5 rounded-xl" style={{ width: '60%' }} />
      {Array.from({ length: lines - 1 }).map((_, i) => (
        <Skeleton key={i} className="h-4 rounded-xl" style={{ width: i % 2 === 0 ? '80%' : '50%' }} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 4 }) {
  return (
    <div className="card !p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-white/5 flex gap-4">
        {[40, 25, 20].map((w, i) => (
          <Skeleton key={i} className="h-3 rounded-lg" style={{ width: `${w}%` }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b border-white/5 flex gap-4 items-center">
          <div className="skeleton w-8 h-8 rounded-full flex-shrink-0" />
          <Skeleton className="h-4 rounded-lg flex-1" />
          <Skeleton className="h-4 rounded-lg" style={{ width: '15%' }} />
          <Skeleton className="h-6 rounded-full" style={{ width: '18%' }} />
        </div>
      ))}
    </div>
  );
}
