import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aegis Chess — Play vs AI & Local 2-Player",
  description:
    "A sleek, 100% client-side chess web app with a fast Alpha-Beta AI opponent, 4 custom SVG piece sets, 6 switchable full-app themes, live clocks, and procedural Web Audio sound effects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans selection:bg-amber-500/30">
        {children}
      </body>
    </html>
  );
}
