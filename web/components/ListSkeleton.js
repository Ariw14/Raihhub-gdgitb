import Spinner from "./Spinner";

export default function ListSkeleton({ rows = 6 }) {
  return (
    <div>
      <p role="status" className="mb-5 flex items-center gap-2 text-sm text-muted">
        <Spinner className="size-4 text-accent" />
        Memuat halaman…
      </p>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="mb-4 h-7 w-48 rounded-inner bg-line" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid gap-2 border-b border-line py-4">
            <div className="h-3 w-32 rounded-inner bg-surface" />
            <div className="h-4 w-2/3 rounded-inner bg-line" />
            <div className="h-3 w-40 rounded-inner bg-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
