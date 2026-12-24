import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Krikbuzz Live – Real-Time Cricket Match Centre with AI",
  description:
    "Follow live cricket scores, ball-by-ball AI commentary, next-over predictions, realtime fan chat, leaderboard, and Ask the Match AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-[#08090B] text-zinc-100 min-h-screen flex flex-col">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-white/10 bg-surface/60 py-6 text-center text-xs text-zinc-500">
            Krikbuzz Live • Real-Time Cricket Match Centre powered by FastAPI WebSockets, PostgreSQL &amp; Gemini AI
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
