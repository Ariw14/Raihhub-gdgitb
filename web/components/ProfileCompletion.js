import Link from "next/link";
import { profileCompletion } from "@/lib/profile-completion";
import { CheckIcon } from "./Icons";

/** Kelengkapan profil berbobot faktor skor. variant="card" (beranda) | "full" (profil). */
export default function ProfileCompletion({ profile, variant = "card" }) {
  const { factors, percent, missing } = profileCompletion(profile);
  if (variant === "card" && missing.length === 0) return null;

  return (
    <section aria-labelledby="kelengkapan" className="rounded-outer border border-line bg-raised p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="kelengkapan" className="text-heading font-semibold">Kelengkapan profil</h2>
          <p className="mt-1 text-sm text-muted">
            {missing.length
              ? `Lengkapi ${missing.map((m) => m.label.toLowerCase()).join(", ")} agar skor lebih akurat.`
              : "Semua faktor skor sudah terisi."}
          </p>
        </div>
        <p className="tabular shrink-0 text-2xl font-semibold text-accent">
          {percent}
          <span className="text-sm">%</span>
        </p>
      </div>
      <div className="meter mt-4" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Kelengkapan profil">
        <span style={{ transform: `scaleX(${percent / 100})` }} />
      </div>
      {variant === "full" && (
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-1">
          {factors.map((f) => (
            <li key={f.key} className="flex items-center gap-2">
              <CheckIcon width={16} height={16} className={f.done ? "text-ok" : "text-line-strong"} />
              <span className={f.done ? undefined : "text-muted"}>{f.label}</span>
              <span className="tabular ml-auto text-xs text-muted">{Math.round(f.weight * 100)}%</span>
              <span className="sr-only">{f.done ? "terisi" : "belum diisi"}</span>
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && (
        <Link href="/profile/edit" className="btn btn-secondary mt-4">
          Lengkapi profil
        </Link>
      )}
    </section>
  );
}
