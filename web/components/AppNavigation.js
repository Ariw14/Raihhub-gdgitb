"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { BookmarkIcon, CompassIcon, HomeIcon, UserIcon } from "./Icons";
import Spinner from "./Spinner";

const NAV = [
  { key: "home", label: "Beranda", Icon: HomeIcon },
  { key: "explore", label: "Jelajah", Icon: CompassIcon },
  { key: "saved", label: "Tersimpan", Icon: BookmarkIcon },
  { key: "profile", label: "Profil", Icon: UserIcon },
];

/** Ikon diganti spinner saat navigasi tertunda: ukuran sama → tanpa pergeseran, tanpa menimpa label. */
function NavIcon({ Icon, size, filled }) {
  const { pending } = useLinkStatus();
  if (pending) {
    return (
      <span role="status" className="grid place-items-center" style={{ width: size, height: size }}>
        <Spinner className="size-3.5" />
        <span className="sr-only">Memuat halaman…</span>
      </span>
    );
  }
  return (
    <Icon
      width={size}
      height={size}
      {...(Icon === BookmarkIcon ? { filled } : {})}
    />
  );
}

export default function AppNavigation({ mobile = false }) {
  const section = usePathname().split("/")[1];
  const active = section === "opportunities" ? "explore" : section;

  if (mobile) {
    return (
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-page pb-safe md:hidden"
      >
        {NAV.map(({ key, label, Icon }) => {
          const current = active === key;
          return (
            <Link
              key={key}
              href={`/${key}`}
              aria-current={current ? "page" : undefined}
              className={`relative flex h-16 flex-col items-center justify-center gap-1 text-xs transition-colors ${
                current ? "font-semibold text-accent" : "text-muted"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-5 top-0 h-0.5 origin-center bg-accent transition-transform duration-200 ${
                  current ? "scale-x-100" : "scale-x-0"
                }`}
              />
              <NavIcon Icon={Icon} size={20} filled={key === "saved" && current} />
              {label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Navigasi utama" className="hidden h-full gap-6 md:flex">
      {NAV.map(({ key, label, Icon }) => {
        const current = active === key;
        return (
          <Link
            key={key}
            href={`/${key}`}
            aria-current={current ? "page" : undefined}
            className={`relative flex items-center gap-2 text-sm transition-colors ${
              current ? "font-semibold text-accent" : "text-muted hover:text-ink"
            }`}
          >
            <NavIcon Icon={Icon} size={16} filled={key === "saved" && current} />
            {label}
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 -bottom-px h-0.5 origin-left bg-accent transition-transform duration-200 ${
                current ? "scale-x-100" : "scale-x-0"
              }`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
