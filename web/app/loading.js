import Spinner from "@/components/Spinner";

export default function Loading() {
  return (
    <div role="status" className="grid min-h-[50dvh] place-items-center px-5">
      <p className="flex items-center gap-2.5 text-sm text-muted">
        <Spinner className="size-5 text-accent" />
        Memuat halaman…
      </p>
    </div>
  );
}
