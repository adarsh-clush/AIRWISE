"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Leaf, LogOut } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseBrowserConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setCurrentUserEmail(data.user.email);
    });
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    setError(null);
    setStatus(null);

    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
        setStatus("Signed in successfully. Redirecting to Command Center...");
        router.push("/dashboard");
      } else {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
        });
        if (err) throw err;
        setStatus(
          "Account created. Check your email for confirmation if required by your Supabase project."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setCurrentUserEmail(null);
    setStatus("Signed out.");
  };

  return (
    <div className="min-h-screen bg-[#070d16] text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">AIRWISE</span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              {mode === "signin" ? "Sign In to AIRWISE" : "Create AIRWISE Account"}
            </CardTitle>
            <CardDescription>
              Sync household profiles, daily protection plans, and habit logs with Supabase Auth &amp; Row Level Security.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!configured ? (
              <Alert variant="warning" title="Supabase Auth Not Configured">
                <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are not set in this environment. You can still evaluate every AIRWISE feature locally using browser storage and demonstration profiles.
              </Alert>
            ) : currentUserEmail ? (
              <div className="space-y-3">
                <Alert variant="success">
                  Signed in as <strong>{currentUserEmail}</strong>.
                </Alert>
                <div className="flex gap-2">
                  <Link href="/dashboard" className="flex-1">
                    <Button className="w-full">Open Command Center</Button>
                  </Link>
                  <Button variant="secondary" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAuth} className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="email" className="text-xs font-medium text-slate-300">
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="password" className="text-xs font-medium text-slate-300">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
                {error ? <Alert variant="error">{error}</Alert> : null}
                {status ? <Alert variant="success">{status}</Alert> : null}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy
                    ? "Working..."
                    : mode === "signin"
                      ? "Sign In"
                      : "Create Account"}
                </Button>
                <button
                  type="button"
                  onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                  className="w-full text-center text-xs text-teal-300 hover:underline cursor-pointer pt-1"
                >
                  {mode === "signin"
                    ? "Need an account? Sign up"
                    : "Already have an account? Sign in"}
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-slate-800">
              <Link href="/dashboard">
                <Button variant="outline" className="w-full">
                  Continue to Command Center
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
