import { CATEGORY_LABELS } from "@/lib/constants.mjs";
import { BriefcaseIcon, GraduationIcon, TrophyIcon } from "./Icons";

const STYLE = {
  magang: { cls: "bg-cat-magang-soft text-cat-magang", Icon: BriefcaseIcon },
  beasiswa: { cls: "bg-cat-beasiswa-soft text-cat-beasiswa", Icon: GraduationIcon },
  lomba: { cls: "bg-cat-lomba-soft text-cat-lomba", Icon: TrophyIcon },
};

/** Warna kategori hanya di badge ini (brief §3). */
export default function CategoryBadge({ category }) {
  const s = STYLE[category];
  if (!s) return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${s.cls}`}>
      <s.Icon width={13} height={13} />
      {CATEGORY_LABELS[category]}
    </span>
  );
}
