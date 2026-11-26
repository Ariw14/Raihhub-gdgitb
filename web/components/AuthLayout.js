import { PARAMETER_WEIGHTS } from "@/lib/domain/relevance.mjs";
import { CheckIcon } from "./Icons";
import ThemeToggle from "./ThemeToggle";
import Wordmark from "./Wordmark";

const POINTS = [
  "Magang, beasiswa, dan kompetisi dari sumber publik dalam satu tempat.",
  `Diurutkan dengan ${Object.keys(PARAMETER_WEIGHTS).length} faktor: minat, keahlian, prodi, semester, dan pengalaman.`,
  "Pantau tenggat peluang yang kamu simpan.",
];

function Intro() {
  return (
    <div>
      <p className="max-w-md text-2xl font-semibold leading-tight text-brand sm:text-3xl">
        Peluang kuliah yang cocok dengan profilmu.
      </p>
      <ul className="mt-6 grid max-w-md gap-3 text-sm text-muted">
        {POINTS.map((p) => (
          <li key={p} className="flex gap-2.5">
            <CheckIcon width={18} height={18} className="mt-px shrink-0 text-ok" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AuthLayout({ title, subtitle, withIntro = false, children }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-gutter">
          <Wordmark />
          <ThemeToggle />
        </div>
      </header>
      <main
        className={`mx-auto px-gutter pb-14 pt-10 sm:pt-16 ${
          withIntro ? "max-w-6xl md:grid md:grid-cols-[1.1fr_1fr] md:items-start md:gap-12 lg:gap-20" : "max-w-md"
        }`}
      >
        {withIntro && (
          <div className="mb-8 hidden md:mb-0 md:block md:pt-10">
            <Intro />
          </div>
        )}
        <div className={withIntro ? "w-full max-w-md rounded-outer border border-line bg-raised p-6 sm:p-8" : undefined}>
          <h1 className="mb-1 text-title font-semibold">{title}</h1>
          <p className="mb-6 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
