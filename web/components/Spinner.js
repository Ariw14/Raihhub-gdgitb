export default function Spinner({ className = "size-4" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full border-2 border-current border-e-transparent motion-safe:animate-spin ${className}`}
    />
  );
}
