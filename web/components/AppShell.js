import Link from "next/link";
import { logout } from "@/app/actions/auth";
import AppNavigation from "./AppNavigation";
import SubmitButton from "./SubmitButton";
import ThemeToggle from "./ThemeToggle";

export default function AppShell({ children }) {
  return (
    <div className="min-h-dvh pb-16 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-page">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5 sm:px-8">
          <Link href="/home" className="text-lg font-bold tracking-tight text-ink">
            Raih<span className="text-accent">Hub</span>
          </Link>
          <AppNavigation />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <form action={logout}>
              <SubmitButton quiet pendingLabel="Keluar…">Keluar</SubmitButton>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">{children}</main>

      <AppNavigation mobile />
    </div>
  );
}
