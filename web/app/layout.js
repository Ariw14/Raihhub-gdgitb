import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { PageViewTracker } from "@/components/PageViewTracker";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#f6f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1318" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body><PageViewTracker />{children}</body>
    </html>
  );
}
