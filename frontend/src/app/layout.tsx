import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Manrope, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KRIKBUZZ LIVE – The Game Never Stops",
  description:
    "AI-powered real-time cricket match centre with live WebSocket scores, 3D stadium visuals, over-by-over predictions, fan leaderboard, moderated chat, and Ask the Match AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${spaceGrotesk.variable}`}
    >
      <body className="font-sans antialiased bg-[#06080F] text-slate-100 min-h-screen flex flex-col stadium-glow">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-white/10 bg-[#0C1222]/80 backdrop-blur-md pb-20 md:pb-0">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-silver">
              <div>
                <p className="font-heading font-bold text-white tracking-wide">
                  KRIKBUZZ <span className="text-accent">LIVE</span>
                </p>
                <p className="mt-0.5 text-slate-400">
                  Real-Time Cricket Match Centre • FastAPI WebSockets, PostgreSQL &amp; Gemini AI
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5 text-slate-400">
                <Link href="/matches" className="hover:text-accent transition">Matches</Link>
                <Link href="/match/demo" className="hover:text-accent transition">Live Centre</Link>
                <Link href="/leaderboard" className="hover:text-accent transition">Leaderboard</Link>
                <Link href="/profile" className="hover:text-accent transition">Profile</Link>
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
