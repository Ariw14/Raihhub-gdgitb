"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookmarkIcon, CompassIcon, HomeIcon, UserIcon } from "./Icons";
import LinkPending from "./LinkPending";

const NAV = [
  { key: "home", label: "Home", Icon: HomeIcon },
  { key: "explore", label: "Explore", Icon: CompassIcon },
  { key: "saved", label: "Saved", Icon: BookmarkIcon },
  { key: "profile", label: "Profile", Icon: UserIcon },
];

export default function AppNavigation({ mobile = false }) {
  const section = usePathname().split("/")[1];
  const active = section === "opportunities" ? "explore" : section;

  return (
    <nav
      aria-label="Navigasi utama"
      className={mobile
        ? "fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-4 border-t border-line bg-page md:hidden"
        : "hidden h-full gap-5 md:flex"}
    >
      {NAV.map(({ key, label, Icon }) => {
        const current = active === key;
        const layout = mobile
          ? "flex-col justify-center gap-0.5 text-xs"
          : "gap-2 text-sm hover:text-ink";
        const selected = current
          ? "font-semibold text-accent md:after:absolute md:after:inset-x-0 md:after:-bottom-px md:after:h-0.5 md:after:bg-accent"
          : "text-muted";
        return (
          <Link
            key={key}
            href={`/${key}`}
            aria-current={current ? "page" : undefined}
            className={`relative flex items-center transition-colors ${layout} ${selected}`}
          >
            <Icon
              width={mobile ? 18 : 16}
              height={mobile ? 18 : 16}
              {...(key === "saved" ? { filled: mobile && current } : {})}
            />
            {label}
            <LinkPending className="absolute end-0 top-2 flex text-accent" />
          </Link>
        );
      })}
    </nav>
  );
}
