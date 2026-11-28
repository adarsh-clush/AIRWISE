"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wind,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_PROFILE_PRESETS } from "@/config/demo-profiles";
import { useAirwise } from "@/hooks/use-airwise-state";

export default function HomePage() {
  const router = useRouter();
  const { applyDemoPreset } = useAirwise();

  const handleLaunchPreset = (presetId: string) => {
    applyDemoPreset(presetId);
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#070d16] text-slate-100">
      <header className="border-b border-slate-800/80 bg-[#09111d]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">AIRWISE</span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">
                Breathe smarter. Live better.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/data-sources" className="text-xs sm:text-sm text-slate-300 hover:text-white">
              Data Provenance
            </Link>
            <Link href="/dashboard">
              <Button size="sm">
                Open Command Center
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <section className="space-y-5 max-w-3xl">
          <Badge variant="emerald">Urban Air Quality Intelligence · India-Ready</Badge>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            Turn live air-quality data into clear, budget-aware family decisions.
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            AIRWISE pairs traceable environmental data from Open-Meteo and OpenAQ v3 with
            deterministic indoor engineering math, household routine planning, and grounded
            Gemini intelligence—without hiding uncertainty or fabricating readings.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/dashboard">
              <Button size="lg">
                Launch Command Center
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/cities">
              <Button variant="secondary" size="lg">
                Explore 6 Indian Cities
              </Button>
            </Link>
            <Link href="/indoor">
              <Button variant="outline" size="lg">
                Indoor ACH Calculator
              </Button>
            </Link>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-white">
                Two-Minute Demonstration Scenarios
              </h2>
              <p className="text-sm text-slate-400">
                Select a realistic Indian household profile to inspect tailored schedules, budget constraints, and city conditions.
              </p>
            </div>
            <Link href="/family" className="text-xs text-emerald-400 hover:underline">
              Or configure your own household →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEMO_PROFILE_PRESETS.map((preset) => (
              <Card key={preset.id} className="flex flex-col justify-between border-slate-800 hover:border-emerald-500/40 transition-colors">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="teal">{preset.cityId.toUpperCase()}</Badge>
                    <span className="text-xs font-mono text-emerald-400">
                      ₹{preset.profile.monthlyBudgetINR.toLocaleString("en-IN")}/mo
                    </span>
                  </div>
                  <CardTitle className="pt-2">{preset.title}</CardTitle>
                  <CardDescription>{preset.subtitle}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-xs text-slate-300">
                    {preset.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant="teal"
                    className="w-full"
                    onClick={() => handleLaunchPreset(preset.id)}
                  >
                    Load {preset.title}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: Activity,
              title: "Explicit AQI Standards",
              body: "Separates US EPA AQI, European AQI, and India CPCB NAQI—only computing CPCB when 24h/8h averaging and minimum pollutant rules are met.",
            },
            {
              icon: MapPin,
              title: "Station vs Model Provenance",
              body: "Ground stations (OpenAQ v3) and atmospheric forecasts (Open-Meteo) are clearly separated with timestamps and freshness badges.",
            },
            {
              icon: ShieldCheck,
              title: "Household Protection Plans",
              body: "Morning, afternoon, and evening guidance tailored to children, older adults, commutes, and strict monthly INR budgets.",
            },
            {
              icon: Wind,
              title: "Deterministic Indoor Advisor",
              body: "Computes Room Volume, ACH = CADR ÷ Volume, target CADR gaps, electricity kWh, and amortized filter expenses.",
            },
            {
              icon: Sparkles,
              title: "Grounded Gemini AI",
              body: "Structured JSON outputs validated via Zod with backend environmental snapshots and deterministic offline fallbacks.",
            },
            {
              icon: BarChart3,
              title: "Transparent Impact Simulator",
              body: "Educational exposure proxy E = Σ(Cᵢ × tᵢ), documented transport CO₂e factors, and habit adherence tracking.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="bg-[#0b1320]">
                <CardHeader>
                  <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-1">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-sm">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </section>
      </main>
    </div>
  );
}
