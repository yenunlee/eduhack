import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "./globals.css";
import { THEME_BOOT } from "@/lib/theme-boot";
import { Stage } from "@/components/stage";

export const metadata: Metadata = {
  title: "Meno · Every classroom is a different question",
  description:
    "Meno listens to how you teach, then finds the classroom technology that fits, with the research to show why.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08090a" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <Stage>{children}</Stage>
      </body>
    </html>
  );
}
