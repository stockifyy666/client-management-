"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { GROUP_TIERS, TIER_COLORS } from "@/lib/groups";
import type { GroupTier } from "@/types";

// Decorative bar widths for left panel (Diamond = widest)
const TIER_BAR_WIDTHS: Record<GroupTier, number> = {
  Diamond:   92,
  Signature: 82,
  Platinum:  72,
  Gold:      62,
  Silver:    52,
  Standard:  42,
  Bronze:    32,
  Basic:     22,
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.refresh();
      router.push("/");
    }
  }

  return (
    <div className="min-h-screen bg-bg-base flex">

      {/* ── Left panel — branding ── */}
      <div className="hidden lg:flex w-[46%] bg-bg-surface border-r border-border-subtle flex-col p-12 select-none">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center shrink-0">
            <span className="text-white font-bold text-base leading-none">S</span>
          </div>
          <span className="text-text-primary font-semibold text-lg tracking-tight">Stockifyy</span>
        </div>

        {/* Headline */}
        <div className="mt-auto">
          <p className="text-xs text-text-muted uppercase tracking-widest mb-4">Management Portal</p>
          <h1 className="text-[2rem] font-semibold text-text-primary leading-tight mb-4">
            Client Group<br />Management
          </h1>
          <p className="text-sm text-text-muted leading-relaxed max-w-[22rem]">
            Organise 10,000+ clients across 8 WhatsApp tiers — uploads, transfers, low-worth follow-ups and number changes in one place.
          </p>

          {/* Tier bars */}
          <div className="mt-10 space-y-2.5">
            {[...GROUP_TIERS].reverse().map((tier) => (
              <div key={tier} className="flex items-center gap-3">
                <div
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: `${TIER_BAR_WIDTHS[tier]}%`,
                    backgroundColor: TIER_COLORS[tier],
                    opacity: 0.8,
                  }}
                />
                <span className="text-xs text-text-muted tabular-nums w-20 shrink-0">{tier}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-auto text-xs text-text-muted pt-10">© 2026 Stockifyy</p>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[22rem] animate-slide-up">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <span className="text-white font-bold text-sm leading-none">S</span>
            </div>
            <div>
              <div className="text-text-primary font-semibold text-sm">Stockifyy</div>
              <div className="text-text-muted text-xs">Management Portal</div>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-text-primary">Welcome back</h2>
            <p className="text-sm text-text-muted mt-1">Sign in to your account</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs text-text-secondary mb-1.5">Email</label>
              <div className="relative">
                <Mail
                  size={14}
                  strokeWidth={1.5}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="admin@stockifyy.com"
                  className="w-full h-10 pl-9 pr-3 bg-bg-surface border border-border-default rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/60 transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs text-text-secondary mb-1.5">Password</label>
              <div className="relative">
                <Lock
                  size={14}
                  strokeWidth={1.5}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full h-10 pl-9 pr-3 bg-bg-surface border border-border-default rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/60 transition-colors"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded transition-colors duration-120 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Sign in <ArrowRight size={14} strokeWidth={1.5} /></>
              )}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}
