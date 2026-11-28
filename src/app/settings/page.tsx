"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, KeyRound, MessageSquare, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useAirwise } from "@/hooks/use-airwise-state";
import type { CredentialStatus } from "@/lib/env";

export default function SettingsPage() {
  const { notifications, setNotifications, savedCities, removeSavedCity } = useAirwise();
  const [credentials, setCredentials] = useState<CredentialStatus | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setCredentials(j.data.credentials as CredentialStatus);
      })
      .catch(() => {});
  }, []);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackStatus(null);
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        feature: "airwise_platform",
        rating: feedbackRating,
        comment: feedbackComment,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setFeedbackStatus("Feedback saved to Supabase.");
      setFeedbackComment("");
    } else {
      setFeedbackStatus(
        json.error?.message || "Sign in with Supabase Auth configured to persist feedback."
      );
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Settings &amp; Provider Readiness
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage alert preferences, saved cities, credential diagnostics, and governance pages.
          </p>
        </div>

        {/* Provider / Credential Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-emerald-400" />
              Server Integration &amp; Credential Status
            </CardTitle>
            <CardDescription>
              Keys are checked strictly on the server and never exposed to client bundles.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              {
                name: "Open-Meteo Air Quality & Weather",
                ok: credentials?.openMeteoAvailable ?? true,
                note: "Keyless public API active",
              },
              {
                name: "OpenAQ v3 Ground Stations",
                ok: credentials?.openaqConfigured ?? false,
                note: credentials?.openaqConfigured
                  ? "OPENAQ_API_KEY configured"
                  : "Missing OPENAQ_API_KEY (modeled data remains separate)",
              },
              {
                name: "Google Gemini AI",
                ok: credentials?.geminiConfigured ?? false,
                note: credentials?.geminiConfigured
                  ? "GEMINI_API_KEY configured"
                  : "Missing GEMINI_API_KEY (deterministic fallback active)",
              },
              {
                name: "Supabase Auth & PostgreSQL",
                ok: credentials?.supabaseConfigured ?? false,
                note: credentials?.supabaseConfigured
                  ? "Supabase URL & anon key configured"
                  : "Missing Supabase env vars (local browser storage active)",
              },
            ].map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-3"
              >
                <div>
                  <div className="font-semibold text-white">{item.name}</div>
                  <div className="text-slate-400 mt-0.5">{item.note}</div>
                </div>
                <Badge variant={item.ok ? "emerald" : "amber"}>
                  {item.ok ? "Ready" : "Fallback"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-teal-400" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs sm:text-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label htmlFor="aqi-threshold" className="text-slate-300">
                US EPA AQI Alert Threshold
              </label>
              <Input
                id="aqi-threshold"
                type="number"
                className="w-32"
                value={notifications.highAqiAlertThreshold}
                onChange={(e) =>
                  setNotifications({
                    ...notifications,
                    highAqiAlertThreshold: Number(e.target.value) || 100,
                  })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.dailyMorningDigest}
                onChange={(e) =>
                  setNotifications({ ...notifications, dailyMorningDigest: e.target.checked })
                }
              />
              Enable Morning Protection Plan Digest
            </label>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.staleDataWarnings}
                onChange={(e) =>
                  setNotifications({ ...notifications, staleDataWarnings: e.target.checked })
                }
              />
              Display Stale Data &amp; Fixture Warnings
            </label>
          </CardContent>
        </Card>

        {/* Saved Cities */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Saved Cities ({savedCities.length})</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {savedCities.map((c) => (
              <Badge key={c.id} variant="neutral" className="py-1 px-3">
                <span>{c.city}</span>
                <button
                  type="button"
                  onClick={() => removeSavedCity(c.id)}
                  className="ml-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                  aria-label={`Remove ${c.city}`}
                >
                  ×
                </button>
              </Badge>
            ))}
          </CardContent>
        </Card>

        {/* Feedback */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              Submit Product Feedback
            </CardTitle>
            <CardDescription>
              Persists to Supabase `user_feedback` when signed in
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitFeedback} className="space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <label htmlFor="rating">Rating (1–5):</label>
                <Input
                  id="rating"
                  type="number"
                  min={1}
                  max={5}
                  value={feedbackRating}
                  onChange={(e) => setFeedbackRating(Number(e.target.value) || 5)}
                  className="w-20"
                />
              </div>
              <Textarea
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Share accuracy or UX feedback..."
              />
              <Button type="submit" variant="teal">
                <CheckCircle2 className="h-4 w-4" />
                Submit Feedback
              </Button>
              {feedbackStatus ? <Alert variant="info">{feedbackStatus}</Alert> : null}
            </form>
          </CardContent>
        </Card>

        {/* Governance Links */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-teal-400" />
              Transparency, Privacy &amp; Disclaimers
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3 text-xs">
            <Link href="/data-sources" className="text-emerald-400 hover:underline">
              Data Sources &amp; AQI Standards
            </Link>
            <Link href="/privacy" className="text-emerald-400 hover:underline">
              Privacy Policy
            </Link>
            <Link href="/disclaimer" className="text-emerald-400 hover:underline">
              Medical &amp; Environmental Disclaimer
            </Link>
            <Link href="/login" className="text-emerald-400 hover:underline">
              Account &amp; Supabase Auth
            </Link>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
