import { Host_Grotesk, Onest } from "next/font/google";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { PageViewTracker } from "@/components/PageViewTracker";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  variable: "--font-host-grotesk",
  display: "swap",
});

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
  display: "swap",
});

const initializeTheme = `
  try {
    const theme = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.theme = theme;
    }
  } catch {}
`;

export const metadata = {
  title: { default: "RaihHub", template: "%s · RaihHub" },
  description: "Temukan beasiswa, magang, dan kompetisi yang sesuai dengan profil kamu.",
};

export const viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${hostGrotesk.variable} ${onest.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body><PageViewTracker />{children}</body>
    </html>
  );
}
