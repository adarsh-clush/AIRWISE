"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Leaf,
  LogIn,
  MapPin,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wind,
  X,
} from "lucide-react";
import { INDIAN_DEMO_CITIES } from "@/config/cities";
import { DEMO_PROFILE_PRESETS } from "@/config/demo-profiles";
import { FOOTER_LINKS, MAIN_NAV_ITEMS, type NavItem } from "@/config/navigation";
import { useAirwise } from "@/hooks/use-airwise-state";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<NavItem["iconName"], React.ComponentType<{ className?: string }>> = {
  activity: Activity,
  map: MapPin,
  shield: ShieldCheck,
  wind: Wind,
  sparkles: Sparkles,
  barChart: BarChart3,
  settings: Settings,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeCity, setActiveCity, household, applyDemoPreset } = useAirwise();

  return (
    <div className="min-h-screen bg-[#070d16] text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#09111d]">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800/80">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <Link href="/dashboard" className="text-base font-bold tracking-tight text-white">
              AIRWISE
            </Link>
            <p className="text-[11px] text-slate-400">Breathe smarter. Live better.</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Primary Navigation">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.iconName];
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-emerald-400" : "text-slate-400 group-hover:text-slate-200"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-3">
          <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="truncate">{household.name}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {household.members.length} member(s) · ₹{household.monthlyBudgetINR.toLocaleString("en-IN")}/mo
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Account / Auth
            </Link>
            <Link href="/data-sources" className="hover:text-slate-200">
              Sources
            </Link>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-slate-300">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070d16]/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-15">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <Link href="/dashboard" className="lg:hidden font-bold text-white tracking-tight">
                AIRWISE
              </Link>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>Environmental Intelligence</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <label className="sr-only" htmlFor="header-city-select">
                Select City
              </label>
              <select
                id="header-city-select"
                value={activeCity.id}
                onChange={(e) => {
                  const found = INDIAN_DEMO_CITIES.find((c) => c.id === e.target.value);
                  if (found) setActiveCity(found);
                }}
                className="h-9 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 text-xs sm:text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-500"
              >
                {INDIAN_DEMO_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.city}
                  </option>
                ))}
                {!INDIAN_DEMO_CITIES.some((c) => c.id === activeCity.id) ? (
                  <option value={activeCity.id}>{activeCity.city}</option>
                ) : null}
              </select>

              <label className="sr-only" htmlFor="header-preset-select">
                Switch Demonstration Profile
              </label>
              <select
                id="header-preset-select"
                value={
                  DEMO_PROFILE_PRESETS.find((p) => p.profile.id === household.id)?.id ?? "custom"
                }
                onChange={(e) => {
                  if (e.target.value !== "custom") applyDemoPreset(e.target.value);
                }}
                className="hidden md:block h-9 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 text-xs sm:text-sm text-teal-300 focus-visible:outline-2 focus-visible:outline-emerald-500"
              >
                {DEMO_PROFILE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    Profile: {p.title}
                  </option>
                ))}
                <option value="custom">Profile: {household.name}</option>
              </select>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileOpen ? (
            <nav
              className="lg:hidden border-t border-slate-800 bg-[#09111d] px-4 py-3 space-y-1"
              aria-label="Mobile Navigation"
            >
              {MAIN_NAV_ITEMS.map((item) => {
                const Icon = ICON_MAP[item.iconName];
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "text-slate-300 hover:bg-slate-800"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-3 text-xs text-slate-400">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  Account / Auth
                </Link>
                {FOOTER_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)}>
                    {l.label}
                  </Link>
                ))}
              </div>
            </nav>
          ) : null}
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
