"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  History,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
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
import { Input, Select } from "@/components/ui/input";
import { INDIAN_DEMO_CITIES } from "@/config/cities";
import { DEMO_PROFILE_PRESETS } from "@/config/demo-profiles";
import { useAirwise } from "@/hooks/use-airwise-state";
import { formatCurrencyINR, formatTimestamp } from "@/lib/utils";
import type { DailyProtectionPlan, PlanGenerationMetadata } from "@/types/ai";
import type {
  AgeGroup,
  CommuteMode,
  HouseholdMember,
  HouseholdProfile,
  VulnerabilityFlag,
} from "@/types/household";

const VULNERABILITY_OPTIONS: Array<{ value: VulnerabilityFlag; label: string }> = [
  { value: "respiratory_sensitivity", label: "Respiratory sensitivity (optional)" },
  { value: "cardiovascular_sensitivity", label: "Cardiovascular sensitivity (optional)" },
  { value: "outdoor_worker_or_commuter", label: "Heavy outdoor commute/work" },
  { value: "regular_outdoor_exercise", label: "Regular outdoor exercise" },
  { value: "pregnant", label: "Pregnancy (optional)" },
  { value: "prefer_not_to_say", label: "Prefer not to specify" },
];

export default function FamilyProtectionPage() {
  const {
    activeCity,
    household,
    setHousehold,
    applyDemoPreset,
    savedPlans,
    savePlanRecord,
  } = useAirwise();

  const [draft, setDraft] = useState<HouseholdProfile>(household);
  const [generating, setGenerating] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [activePlan, setActivePlan] = useState<{
    plan: DailyProtectionPlan;
    metadata: PlanGenerationMetadata;
  } | null>(
    savedPlans[0]
      ? { plan: savedPlans[0].plan, metadata: savedPlans[0].metadata }
      : null
  );

  // Sync draft when user picks a demo preset from top bar
  React.useEffect(() => {
    setDraft(household);
  }, [household]);

  const updateMember = (idx: number, patch: Partial<HouseholdMember>) => {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const toggleMemberConsideration = (idx: number, flag: VulnerabilityFlag) => {
    setDraft((prev) => ({
      ...prev,
      members: prev.members.map((m, i) => {
        if (i !== idx) return m;
        const exists = m.considerations.includes(flag);
        return {
          ...m,
          considerations: exists
            ? m.considerations.filter((c) => c !== flag)
            : [...m.considerations, flag],
        };
      }),
    }));
  };

  const addMember = () => {
    setDraft((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        {
          id: `mem-${Date.now()}`,
          displayName: `Member ${prev.members.length + 1}`,
          ageGroup: "adult",
          considerations: [],
          scheduleSummary: "Daytime routine",
          commuteMode: "bus",
          commuteMinutesPerDay: 30,
          outdoorExerciseMinutes: 20,
        },
      ],
    }));
  };

  const removeMember = (idx: number) => {
    if (draft.members.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      members: prev.members.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveAndGenerate = async () => {
    const updated: HouseholdProfile = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    setHousehold(updated);
    setSaveNotice("Household profile saved locally. Generating personalized daily plan...");

    // Best-effort cloud sync if authenticated
    try {
      const cloudRes = await fetch("/api/household", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (cloudRes.ok) {
        setSaveNotice("Household synced to Supabase PostgreSQL. Generating daily plan...");
      }
    } catch {
      // Local persistence already succeeded
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/plans/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityId: updated.cityId || activeCity.id,
          household: updated,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        const nextPlan = json.data.plan as DailyProtectionPlan;
        const nextMeta = json.data.metadata as PlanGenerationMetadata;
        setActivePlan({ plan: nextPlan, metadata: nextMeta });
        savePlanRecord({
          id: `plan-${Date.now()}`,
          plan: nextPlan,
          metadata: nextMeta,
          householdName: updated.name,
          savedAt: new Date().toISOString(),
        });
        setSaveNotice("Daily protection plan generated and archived to plan history.");
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Family Protection &amp; Daily Planner
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Configure household routines, commute patterns, and monthly INR budget. Medical disclosures are strictly optional.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_PROFILE_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant={draft.id === preset.profile.id ? "primary" : "secondary"}
                size="sm"
                onClick={() => applyDemoPreset(preset.id)}
              >
                {preset.title}
              </Button>
            ))}
          </div>
        </div>

        {saveNotice ? (
          <Alert variant="success" title="Household Updated">
            {saveNotice}
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Household Onboarding Form */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-400" />
                Household Configuration
              </CardTitle>
              <CardDescription>
                Skip any optional fields you do not wish to share.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="hh-name">
                  Household Name
                </label>
                <Input
                  id="hh-name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300" htmlFor="hh-city">
                    Primary City
                  </label>
                  <Select
                    id="hh-city"
                    value={draft.cityId}
                    onChange={(e) => {
                      const city = INDIAN_DEMO_CITIES.find((c) => c.id === e.target.value);
                      setDraft({
                        ...draft,
                        cityId: e.target.value,
                        cityName: city?.city ?? e.target.value,
                      });
                    }}
                  >
                    {INDIAN_DEMO_CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.city}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300" htmlFor="hh-budget">
                    Monthly Budget (₹)
                  </label>
                  <Input
                    id="hh-budget"
                    type="number"
                    min={0}
                    value={draft.monthlyBudgetINR}
                    onChange={(e) =>
                      setDraft({ ...draft, monthlyBudgetINR: Number(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300" htmlFor="hh-home">
                    Home Type
                  </label>
                  <Select
                    id="hh-home"
                    value={draft.homeConfig.homeType}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        homeConfig: {
                          ...draft.homeConfig,
                          homeType: e.target.value as HouseholdProfile["homeConfig"]["homeType"],
                        },
                      })
                    }
                  >
                    <option value="apartment">Apartment</option>
                    <option value="independent_house">Independent House</option>
                    <option value="hostel_pg">Hostel / PG</option>
                    <option value="shared_flat">Shared Flat</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300" htmlFor="hh-lang">
                    Preferred Language
                  </label>
                  <Select
                    id="hh-lang"
                    value={draft.preferredLanguage}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        preferredLanguage: e.target.value as HouseholdProfile["preferredLanguage"],
                      })
                    }
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="bn">Bengali (বাংলা)</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.homeConfig.hasAirPurifier}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        homeConfig: { ...draft.homeConfig, hasAirPurifier: e.target.checked },
                      })
                    }
                  />
                  Has Air Purifier
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.homeConfig.hasKitchenExhaust}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        homeConfig: { ...draft.homeConfig, hasKitchenExhaust: e.target.checked },
                      })
                    }
                  />
                  Kitchen Exhaust
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.homeConfig.nearMajorRoad}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        homeConfig: { ...draft.homeConfig, nearMajorRoad: e.target.checked },
                      })
                    }
                  />
                  Near Major Road
                </label>
              </div>

              {/* Members */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Household Members ({draft.members.length})
                  </h3>
                  <Button variant="outline" size="sm" onClick={addMember}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Member
                  </Button>
                </div>

                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {draft.members.map((member, idx) => (
                    <div
                      key={member.id}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Input
                          value={member.displayName}
                          onChange={(e) => updateMember(idx, { displayName: e.target.value })}
                          aria-label={`Member ${idx + 1} name`}
                          className="h-8 text-xs"
                        />
                        {draft.members.length > 1 ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeMember(idx)}
                            aria-label={`Remove ${member.displayName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                          </Button>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          value={member.ageGroup}
                          onChange={(e) =>
                            updateMember(idx, { ageGroup: e.target.value as AgeGroup })
                          }
                          className="h-8 text-xs"
                        >
                          <option value="infant_toddler">Infant / Toddler</option>
                          <option value="child">Child (4–12)</option>
                          <option value="teen">Teen (13–17)</option>
                          <option value="adult">Adult</option>
                          <option value="older_adult">Older Adult (60+)</option>
                        </Select>

                        <Select
                          value={member.commuteMode}
                          onChange={(e) =>
                            updateMember(idx, { commuteMode: e.target.value as CommuteMode })
                          }
                          className="h-8 text-xs"
                        >
                          <option value="metro_rail">Metro Rail</option>
                          <option value="bus">Bus</option>
                          <option value="two_wheeler">Two-Wheeler</option>
                          <option value="auto_rickshaw">Auto-Rickshaw</option>
                          <option value="walking">Walking</option>
                          <option value="cycling">Cycling</option>
                          <option value="car_ac">Car (AC)</option>
                          <option value="work_from_home">Work/Stay at Home</option>
                        </Select>
                      </div>

                      <Input
                        value={member.scheduleSummary}
                        onChange={(e) => updateMember(idx, { scheduleSummary: e.target.value })}
                        placeholder="Daily schedule (e.g. 08:00–14:30 school)"
                        className="h-8 text-xs"
                      />

                      <div className="flex flex-wrap gap-2 pt-1">
                        {VULNERABILITY_OPTIONS.map((opt) => (
                          <label
                            key={opt.value}
                            className="flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={member.considerations.includes(opt.value)}
                              onChange={() => toggleMemberConsideration(idx, opt.value)}
                            />
                            {opt.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Button
                className="w-full"
                size="lg"
                onClick={() => void handleSaveAndGenerate()}
                disabled={generating}
              >
                <Sparkles className="h-4 w-4" />
                {generating ? "Generating Personalized Plan..." : "Save & Generate Daily Plan"}
              </Button>
            </CardContent>
          </Card>

          {/* Generated Daily Plan + History */}
          <div className="lg:col-span-7 space-y-5">
            {activePlan ? (
              <Card className="border-emerald-500/30">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-emerald-400" />
                      Daily Protection Plan — {activePlan.plan.city}
                    </CardTitle>
                    <Badge variant="emerald">
                      Est. Spend: {formatCurrencyINR(activePlan.plan.estimatedExpenditureInr)}
                    </Badge>
                  </div>
                  <CardDescription>
                    Standard: {activePlan.plan.aqiStandardCited} · Engine:{" "}
                    {activePlan.metadata.provider} ({activePlan.metadata.modelIdentifier})
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 text-sm">
                  <p className="text-slate-200 leading-relaxed">
                    {activePlan.plan.dailyEnvironmentalSummary}
                  </p>

                  {/* Morning / Afternoon / Evening */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { label: "Morning Routine", slot: activePlan.plan.morningRoutine },
                      { label: "Afternoon Routine", slot: activePlan.plan.afternoonRoutine },
                      { label: "Evening Routine", slot: activePlan.plan.eveningRoutine },
                    ].map((r) => (
                      <div
                        key={r.label}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-emerald-300">{r.label}</span>
                          <span className="font-mono text-slate-400">{r.slot.window}</span>
                        </div>
                        <p className="text-xs text-slate-200">{r.slot.guidance}</p>
                        <p className="text-[11px] text-slate-400">{r.slot.rationale}</p>
                      </div>
                    ))}
                  </div>

                  {/* Suggestions Lists */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {[
                      { title: "Outdoor Activity Suggestions", items: activePlan.plan.outdoorActivitySuggestions },
                      { title: "Commute Suggestions", items: activePlan.plan.commuteSuggestions },
                      { title: "Indoor Protection", items: activePlan.plan.indoorProtectionSuggestions },
                      { title: "Sustainable Swaps", items: activePlan.plan.sustainableSwaps },
                    ].map((group) => (
                      <div key={group.title} className="rounded-lg border border-slate-800/80 p-3.5 space-y-2">
                        <h4 className="font-semibold text-white">{group.title}</h4>
                        <ul className="space-y-1.5 text-slate-300">
                          {group.items.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Data Limitations */}
                  <Alert variant="info" title="Data Limitations & Provenance">
                    <ul className="list-disc pl-4 space-y-1">
                      {activePlan.plan.dataLimitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </Alert>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-8 text-center text-sm text-slate-400">
                  Click &ldquo;Save &amp; Generate Daily Plan&rdquo; to create a tailored household plan.
                </CardContent>
              </Card>
            )}

            {/* Plan History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-teal-400" />
                  Saved Plan History ({savedPlans.length})
                </CardTitle>
                <CardDescription>Review previously generated daily plans</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {savedPlans.length === 0 ? (
                  <p className="text-xs text-slate-400">No archived plans yet.</p>
                ) : (
                  savedPlans.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setActivePlan({ plan: rec.plan, metadata: rec.metadata })}
                      className="w-full text-left flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 hover:border-emerald-500/40 px-3.5 py-2.5 text-xs cursor-pointer"
                    >
                      <div>
                        <span className="font-semibold text-white">
                          {rec.plan.city} — {rec.householdName}
                        </span>
                        <div className="text-slate-400 flex items-center gap-2 mt-0.5">
                          <Clock className="h-3 w-3" />
                          <span>{formatTimestamp(rec.savedAt)}</span>
                        </div>
                      </div>
                      <Badge variant="neutral">{rec.plan.planDate}</Badge>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
