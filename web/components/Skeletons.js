// Skeleton per-rute meniru geometri akhir (kurangi lompatan saat konten masuk). Animasi: opacity.
import Spinner from "./Spinner";

const Bar = ({ className }) => <div className={`rounded-inner bg-surface ${className}`} />;

function Status() {
  return (
    <p role="status" className="mb-6 flex items-center gap-2 text-sm text-muted">
      <Spinner className="size-4 text-accent" />
      Memuat halaman…
    </p>
  );
}

export function CardSkeleton() {
  return (
    <div className="grid gap-3 rounded-outer border border-line bg-raised p-5">
      <Bar className="h-5 w-24" />
      <Bar className="h-5 w-3/4" />
      <Bar className="h-4 w-1/2" />
      <Bar className="mt-2 h-9 w-full" />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div>
      <Status />
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <Bar className="h-8 w-56" />
        <Bar className="mt-2 h-5 w-80 max-w-full" />
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => <Bar key={i} className="h-20" />)}
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-x-10">
          <div className="grid gap-3">{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</div>
          <Bar className="h-64" />
        </div>
      </div>
    </div>
  );
}

export function ExploreSkeleton() {
  return (
    <div>
      <Status />
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <Bar className="h-8 w-52" />
        <Bar className="mt-5 h-11 w-full" />
        <Bar className="mt-4 h-36 w-full" />
        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="grid gap-3">{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</div>
          <Bar className="hidden h-96 lg:block" />
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div>
      <Status />
      <div aria-hidden="true" className="motion-safe:animate-pulse lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
        <div className="grid gap-3">
          <Bar className="h-5 w-32" />
          <Bar className="h-9 w-3/4" />
          <Bar className="h-5 w-1/3" />
          <Bar className="mt-4 h-40 w-full" />
          <Bar className="h-40 w-full" />
        </div>
        <Bar className="hidden h-72 lg:block" />
      </div>
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div>
      <Status />
      <div aria-hidden="true" className="grid gap-3 motion-safe:animate-pulse">
        <Bar className="h-8 w-48" />
        <Bar className="h-5 w-72 max-w-full" />
        {[0, 1, 2, 3].map((i) => <CardSkeleton key={i} />)}
      </div>
    </div>
  );
}
