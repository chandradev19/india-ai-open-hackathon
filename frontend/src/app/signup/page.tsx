"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import { Radio } from "lucide-react";

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup(name, email, password);
      router.push("/match/demo");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/10 bg-surface p-7 shadow-2xl shadow-black/40">
        <div className="flex flex-col items-center text-center mb-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 text-accent mb-3">
            <Radio className="h-5 w-5" />
          </span>
          <h1 className="text-2xl font-bold text-white">Join Krikbuzz Live</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Create your fan account to compete on the leaderboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Display Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Virat Superfan"
              className="w-full rounded-xl border border-white/10 bg-[#08090B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fan@krikbuzz.live"
              className="w-full rounded-xl border border-white/10 bg-[#08090B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-white/10 bg-[#08090B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent py-2.5 text-sm font-bold text-[#08090B] hover:bg-green-400 disabled:opacity-50 transition"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="text-accent font-semibold hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
