import Link from "next/link";

/**
 * Mark "Cakram Tangga": medali (lingkaran) dibelah satu tangga yang naik ke kanan atas —
 * perjalanan naik terukir di dalam pencapaiannya. Dua belahan flat, warna dari token sehingga ikut tema.
 * Di ≤ 32 px dipakai gambar khusus ukuran kecil (3 anak tangga lebih besar, celah lebih lebar).
 * Sumber geometri: brand kit "Cakram Tangga" (viewBox 256).
 */
const MARK_PATHS = {
  regular: {
    stairs: "M70 223.81L70 180L114 180L114 136L158 136L158 92L202 92L202 48L206.38 48A112 112 0 0 1 70 223.81Z",
    summit: "M49.62 208L54 208L54 164L98 164L98 120L142 120L142 76L186 76L186 32.19A112 112 0 0 0 49.62 208Z",
  },
  small: {
    stairs: "M44.82 203L107 203L107 139L171 139L171 75L226.67 75A112 112 0 0 1 44.82 203Z",
    summit: "M29.33 181L85 181L85 117L149 117L149 53L211.18 53A112 112 0 0 0 29.33 181Z",
  },
};

export function LogoMark({ size = 24, className = "", inverted = false }) {
  const paths = size <= 32 ? MARK_PATHS.small : MARK_PATHS.regular;
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <path d={paths.stairs} className={inverted ? "fill-[#818cf8]" : "fill-accent"} />
      <path d={paths.summit} className={inverted ? "fill-[#c7d2fe]" : "fill-logo-summit"} />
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
