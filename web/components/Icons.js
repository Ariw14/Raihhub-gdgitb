// Ikon: Lucide (named import → tree-shaken per ikon). Wrapper menjaga API lama
// (width/height, filled) dan default 18px / stroke 1.75 / aria-hidden.
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  CalendarDays,
  CircleCheck,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  GitCompareArrows,
  GraduationCap,
  House,
  Inbox,
  MapPin,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Sun,
  Trophy,
  User,
  Wallet,
  X,
} from "lucide-react";

const wrap = (Icon) => {
  const Wrapped = ({ width = 18, height = 18, ...props }) => (
    <Icon width={width} height={height} strokeWidth={1.75} aria-hidden="true" {...props} />
  );
  return Wrapped;
};

export const MoonIcon = wrap(Moon);
export const SunIcon = wrap(Sun);
export const HomeIcon = wrap(House);
export const CompassIcon = wrap(Compass);
export const UserIcon = wrap(User);
export const SearchIcon = wrap(Search);
export const CalendarIcon = wrap(CalendarDays);
export const PinIcon = wrap(MapPin);
export const ExternalIcon = wrap(ExternalLink);
export const ArrowLeftIcon = wrap(ArrowLeft);
export const ArrowRightIcon = wrap(ArrowRight);
export const FileIcon = wrap(FileText);
export const PlusIcon = wrap(Plus);
export const XIcon = wrap(X);
export const BellIcon = wrap(Bell);
export const BriefcaseIcon = wrap(Briefcase);
export const GraduationIcon = wrap(GraduationCap);
export const TrophyIcon = wrap(Trophy);
export const WalletIcon = wrap(Wallet);
export const ClockIcon = wrap(Clock);
export const CheckIcon = wrap(CircleCheck);
export const StarIcon = wrap(Star);
export const CompareIcon = wrap(GitCompareArrows);
export const FilterIcon = wrap(SlidersHorizontal);
export const InboxIcon = wrap(Inbox);

export function BookmarkIcon({ filled = false, width = 18, height = 18, ...props }) {
  return (
    <Bookmark
      width={width}
      height={height}
      strokeWidth={1.75}
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
      {...props}
    />
  );
}
