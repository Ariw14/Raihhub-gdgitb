import Link from "next/link";

export default function Wordmark({ href = "/", current = false }) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className="inline-flex min-h-tap items-center text-lg font-bold tracking-tight text-ink"
    >
      Raih<span className="text-accent">Hub</span>
    </Link>
  );
}
