import { PARAMETER_LABELS } from "@/lib/constants.mjs";
import { PARAMETER_WEIGHTS } from "@/lib/domain/relevance.mjs";

/** Penjelasan skor dari bobot nyata di relevance.mjs (bukan data contoh). */
export default function ScoringExplainer({ heading = "h2", hint = true }) {
  const Heading = heading;
  return (
    <div>
      <Heading className="text-heading font-semibold">Cara skor relevansi dihitung</Heading>
      <p className="mt-1 text-sm text-muted">
        {hint && "Pilih peluang di daftar untuk melihat detail dan rincian skornya. "}Skor memakai lima faktor dengan
        bobot tetap:
      </p>
      <dl className="mt-5 grid gap-3">
        {Object.entries(PARAMETER_WEIGHTS).map(([key, weight]) => (
          <div key={key} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.75rem] items-center gap-3 text-sm">
            <dt>{PARAMETER_LABELS[key]}</dt>
            <dd className="meter" aria-hidden="true">
              <span style={{ transform: `scaleX(${weight})` }} />
            </dd>
            <dd className="tabular text-right font-semibold">{Math.round(weight * 100)}%</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs text-muted">
        Data profil yang belum diisi tidak dihitung nol. Skor hanya mengurutkan, bukan jaminan lolos seleksi.
      </p>
    </div>
  );
}
