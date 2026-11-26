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
    <div className="min-h-dvh pb-[calc(4rem+var(--safe-bottom))] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-line bg-page">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-gutter">
          <Wordmark href="/home" />
          <AppNavigation />
          <div className="ml-auto flex items-center gap-1">
            <Link href="/notifications" aria-label="Notifikasi" className="btn btn-quiet btn-icon">
              <BellIcon />
            </Link>
            <ThemeToggle />
            <form action={logout}>
              <SubmitButton quiet pendingLabel="Keluar…">Keluar</SubmitButton>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-gutter py-8 sm:py-10">{children}</main>

      <CompareTray />
      <AppNavigation mobile />
    </div>
  );
}
