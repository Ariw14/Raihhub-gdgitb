import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function AuthLayout({ title, subtitle, intro, children }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Raih<span className="text-accent">Hub</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className={`mx-auto px-5 pb-14 pt-12 sm:px-8 sm:pt-20 ${
        intro ? "max-w-6xl md:grid md:grid-cols-[1.15fr_1fr] md:gap-12 lg:gap-16" : "max-w-md"
      }`}>
        {intro && (
          <div className="mb-8 border-b border-line pb-8 md:mb-0 md:border-r md:border-b-0 md:pb-0 md:pr-10">
            {intro}
          </div>
        )}
        <div className={intro ? "w-full max-w-md" : undefined}>
          <h1 className="mb-2 text-3xl font-semibold">{title}</h1>
          <p className="mb-7 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
