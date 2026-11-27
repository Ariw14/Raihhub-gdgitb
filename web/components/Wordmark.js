import Link from "next/link";

/**
 * Mark "Ascending Match Bars": tiga bilah bertingkat = bar faktor relevansi; bilah tertinggi
 * berujung panah (meraih). Flat, tanpa gradien/bayangan; warna dari token sehingga ikut tema.
 */
export function LogoMark({ size = 24, className = "", inverted = false }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <rect x="3" y="18" width="7" height="11" rx="2" className={inverted ? "fill-chapter-ink" : "fill-brand"} />
      <rect x="12.5" y="12" width="7" height="17" rx="2" className={inverted ? "fill-chapter-ink" : "fill-brand"} />
      <path d="M22 29a2 2 0 0 1-2-2V9.8L25.5 3 31 9.8V27a2 2 0 0 1-2 2Z" className={inverted ? "fill-[#818cf8]" : "fill-accent"} />
    </svg>
  );
}

export default function Wordmark({ href = "/", current = false, variant = "full", size = 24, inverted = false }) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      aria-label={variant === "icon" ? "RaihHub" : undefined}
      className={`font-display inline-flex min-h-tap items-center gap-2 text-lg font-bold tracking-[-0.03em] ${
        inverted ? "text-chapter-ink" : "text-ink"
      }`}
    >
      <LogoMark size={size} inverted={inverted} />
      {variant === "full" && (
        <span>
          Raih<span className={inverted ? "text-[#a5b4fc]" : "text-accent"}>Hub</span>
        </span>
      )}
    </Link>
  );
}
