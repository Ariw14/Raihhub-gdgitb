import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { CompareTray } from "./Compare";
import { BellIcon } from "./Icons";
import AppNavigation from "./AppNavigation";
import SubmitButton from "./SubmitButton";
import ThemeToggle from "./ThemeToggle";
import Wordmark from "./Wordmark";

export default function AppShell({ children }) {
  return (
    <div className="min-h-dvh overflow-x-clip pb-[calc(5.25rem+var(--safe-bottom))] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-gutter sm:h-16 sm:gap-8">
          <Wordmark href="/home" />
          <AppNavigation />
          <div className="ml-auto flex items-center gap-1">
            <Link href="/notifications" aria-label="Notifikasi" className="btn btn-quiet btn-icon">
              <BellIcon />
            </Link>
            <ThemeToggle />
            <form action={logout} className="ml-1 border-l border-line pl-1.5">
              <SubmitButton quiet className="px-2.5 text-xs sm:px-3 sm:text-sm" pendingLabel="Keluar…">
                Keluar
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-gutter py-5 sm:py-8 lg:py-10">{children}</main>

      <CompareTray />
      <AppNavigation mobile />
    </div>
  );
}
