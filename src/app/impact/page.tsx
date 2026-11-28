"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckSquare, Leaf, Plus, Square, Wallet } from "lucide-react";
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
import { useAirwise } from "@/hooks/use-airwise-state";
import {
  calculateBudgetUtilization,
  calculateCommuteEmissions,
  calculateExposureProxy,
} from "@/lib/calculations/impact";
import { formatCurrencyINR } from "@/lib/utils";
import type { CommuteEmissionsInput, ExposureMicroenvironment } from "@/types/impact";

export default function ImpactIntelligencePage() {
  const { household, habits, toggleHabitToday, addCustomHabit } = useAirwise();

  // Scenario inputs
  const [commuteConcBaseline, setCommuteConcBaseline] = useState(115);
  const [commuteConcImproved, setCommuteConcImproved] = useState(65);
  const [commuteHours, setCommuteHours] = useState(1.5);
  const [indoorConcBaseline, setIndoorConcBaseline] = useState(48);
  const [indoorConcImproved, setIndoorConcImproved] = useState(18);
  const [indoorHours, setIndoorHours] = useState(16);
  const [outdoorExerciseHours, setOutdoorExerciseHours] = useState(1);

  const [commuteInput, setCommuteInput] = useState<CommuteEmissionsInput>({
    oneWayDistanceKm: 12,
    tripsPerWeek: 10,
    fromMode: "petrol_car",
    toMode: "metro_rail",
  });

  const [electricityCostInr, setElectricityCostInr] = useState(280);
  const [filterAmortizedInr, setFilterAmortizedInr] = useState(350);
  const [masksAndSuppliesInr, setMasksAndSuppliesInr] = useState(300);
  const [oneTimeHardwareCostInr, setOneTimeHardwareCostInr] = useState(0);

  const [newHabitTitle, setNewHabitTitle] = useState("");

  const exposureResult = useMemo(() => {
    const baseline: ExposureMicroenvironment[] = [
      {
        label: "Commute",
        concentrationUgM3: commuteConcBaseline,
        durationHours: commuteHours,
        sourceNote: "Baseline roadside assumption",
      },
      {
        label: "Indoors (Home)",
        concentrationUgM3: indoorConcBaseline,
        durationHours: indoorHours,
        sourceNote: "Baseline unpurified indoor assumption",
      },
      {
        label: "Outdoor Activity",
        concentrationUgM3: 75,
        durationHours: outdoorExerciseHours,
        sourceNote: "Peak-hour outdoor assumption",
      },
    ];

    const improved: ExposureMicroenvironment[] = [
      {
        label: "Commute",
        concentrationUgM3: commuteConcImproved,
        durationHours: commuteHours,
        sourceNote: "Off-peak / N95 / closed transit scenario",
      },
      {
        label: "Indoors (Home)",
        concentrationUgM3: indoorConcImproved,
        durationHours: indoorHours,
        sourceNote: "Timed ventilation + HEPA scenario",
      },
      {
        label: "Outdoor Activity",
        concentrationUgM3: 45,
        durationHours: outdoorExerciseHours,
        sourceNote: "Best dispersion window scenario",
      },
    ];

    return calculateExposureProxy({ baseline, improved });
  }, [
    commuteConcBaseline,
    commuteConcImproved,
    commuteHours,
    indoorConcBaseline,
    indoorConcImproved,
    indoorHours,
    outdoorExerciseHours,
  ]);

  const commuteResult = useMemo(
    () => calculateCommuteEmissions(commuteInput),
    [commuteInput]
  );

  const budgetResult = useMemo(
    () =>
      calculateBudgetUtilization({
        monthlyBudgetInr: household.monthlyBudgetINR,
        electricityCostInr,
        filterAmortizedInr,
        masksAndSuppliesInr,
        oneTimeHardwareCostInr,
      }),
    [
      household.monthlyBudgetINR,
      electricityCostInr,
      filterAmortizedInr,
      masksAndSuppliesInr,
      oneTimeHardwareCostInr,
    ]
  );

  const today = new Date().toISOString().slice(0, 10);
  const completedTodayCount = habits.filter((h) => h.completedDates.includes(today)).length;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Impact Intelligence &amp; Scenario Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Transparent deterministic models for educational exposure proxies, documented commute emissions, household budget utilization, and habit tracking.
          </p>
        </div>

        <Alert variant="warning" title="Transparency & Non-Medical Boundary">
          {exposureResult.disclaimer}
        </Alert>

        {/* Top Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="bg-[#0b1320]">
            <CardHeader className="pb-1">
              <CardDescription>Educational Exposure Proxy Delta</CardDescription>
              <CardTitle className="text-2xl font-mono text-emerald-400">
                -{exposureResult.deltaUgM3Hours} µg·h/m³ ({exposureResult.relativeChangePercent}%)
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-400">
              {exposureResult.methodologyLabel}
            </CardContent>
          </Card>

          <Card className="bg-[#0b1320]">
            <CardHeader className="pb-1">
              <CardDescription>Weekly Commute CO₂e Difference</CardDescription>
              <CardTitle className="text-2xl font-mono text-teal-300">
                {commuteResult.weeklySavingsKgCo2e} kg CO₂e/wk
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-400">
              ~{commuteResult.annualizedSavingsKgCo2e} kg CO₂e/year (50 active weeks)
            </CardContent>
          </Card>

          <Card className="bg-[#0b1320]">
            <CardHeader className="pb-1">
              <CardDescription>
                Monthly Budget Utilization ({formatCurrencyINR(household.monthlyBudgetINR)} cap)
              </CardDescription>
              <CardTitle
                className={`text-2xl font-mono ${
                  budgetResult.withinBudget ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {budgetResult.utilizationPercent}% ({formatCurrencyINR(budgetResult.monthlyRecurringInr)})
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-400">
              {budgetResult.withinBudget
                ? `${formatCurrencyINR(budgetResult.budgetRemainingInr)} remaining monthly headroom`
                : `Exceeds monthly budget by ${formatCurrencyINR(Math.abs(budgetResult.budgetRemainingInr))}`}
            </CardContent>
          </Card>
        </div>

        {/* Scenario Simulator & Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Exposure Scenario Controls</CardTitle>
              <CardDescription>
                Modify microenvironment PM₂.₅ assumptions (µg/m³) &amp; daily hours
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-400">Commute Baseline (µg/m³)</label>
                  <Input
                    type="number"
                    value={commuteConcBaseline}
                    onChange={(e) => setCommuteConcBaseline(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">Commute Mitigated (µg/m³)</label>
                  <Input
                    type="number"
                    value={commuteConcImproved}
                    onChange={(e) => setCommuteConcImproved(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-400">Indoor Baseline (µg/m³)</label>
                  <Input
                    type="number"
                    value={indoorConcBaseline}
                    onChange={(e) => setIndoorConcBaseline(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">Indoor Filtered (µg/m³)</label>
                  <Input
                    type="number"
                    value={indoorConcImproved}
                    onChange={(e) => setIndoorConcImproved(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-slate-400">Commute (h/d)</label>
                  <Input
                    type="number"
                    step="0.5"
                    value={commuteHours}
                    onChange={(e) => setCommuteHours(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">Indoors (h/d)</label>
                  <Input
                    type="number"
                    step="0.5"
                    value={indoorHours}
                    onChange={(e) => setIndoorHours(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">Outdoor (h/d)</label>
                  <Input
                    type="number"
                    step="0.5"
                    value={outdoorExerciseHours}
                    onChange={(e) => setOutdoorExerciseHours(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">
                Before vs. After Time-Weighted Exposure Proxy (µg·h/m³)
              </CardTitle>
              <CardDescription>
                Baseline total: {exposureResult.baselineProxyUgM3Hours} vs. Scenario total:{" "}
                {exposureResult.improvedProxyUgM3Hours} µg·h/m³
              </CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={exposureResult.breakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0d1624",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="baselineContribution"
                    name="Baseline (µg·h/m³)"
                    fill="#64748b"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="improvedContribution"
                    name="Mitigated Scenario (µg·h/m³)"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Commute Emissions & Household Budget */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Leaf className="h-4 w-4 text-emerald-400" />
                Sustainable Commute Calculator
              </CardTitle>
              <CardDescription>
                Calculated strictly from documented India GHG Program &amp; DEFRA factors
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400">One-way Distance (km)</label>
                  <Input
                    type="number"
                    min={0}
                    value={commuteInput.oneWayDistanceKm}
                    onChange={(e) =>
                      setCommuteInput({
                        ...commuteInput,
                        oneWayDistanceKm: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="text-slate-400">Trips / Week</label>
                  <Input
                    type="number"
                    min={0}
                    value={commuteInput.tripsPerWeek}
                    onChange={(e) =>
                      setCommuteInput({
                        ...commuteInput,
                        tripsPerWeek: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400">Baseline Mode</label>
                  <Select
                    value={commuteInput.fromMode}
                    onChange={(e) =>
                      setCommuteInput({
                        ...commuteInput,
                        fromMode: e.target.value as CommuteEmissionsInput["fromMode"],
                      })
                    }
                  >
                    <option value="petrol_car">Petrol Car (Solo)</option>
                    <option value="petrol_two_wheeler">Petrol Two-Wheeler</option>
                    <option value="auto_rickshaw">Auto-Rickshaw</option>
                    <option value="diesel_bus">Diesel Bus</option>
                  </Select>
                </div>
                <div>
                  <label className="text-slate-400">Sustainable Swap</label>
                  <Select
                    value={commuteInput.toMode}
                    onChange={(e) =>
                      setCommuteInput({
                        ...commuteInput,
                        toMode: e.target.value as CommuteEmissionsInput["toMode"],
                      })
                    }
                  >
                    <option value="metro_rail">Metro Rail</option>
                    <option value="electric_bus">Electric City Bus</option>
                    <option value="carpool_2x">Carpool (2 occupants)</option>
                    <option value="cycling">Cycling</option>
                    <option value="walking">Walking</option>
                  </Select>
                </div>
              </div>

              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-400 pt-2">
                {commuteResult.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="h-4 w-4 text-teal-400" />
                Household Protection Budget Breakdown
              </CardTitle>
              <CardDescription>
                Monthly recurring expenses vs. one-time hardware purchases
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400">Purifier Electricity (₹/mo)</label>
                  <Input
                    type="number"
                    min={0}
                    value={electricityCostInr}
                    onChange={(e) => setElectricityCostInr(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">Filter Amortization (₹/mo)</label>
                  <Input
                    type="number"
                    min={0}
                    value={filterAmortizedInr}
                    onChange={(e) => setFilterAmortizedInr(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">N95 Masks &amp; Supplies (₹/mo)</label>
                  <Input
                    type="number"
                    min={0}
                    value={masksAndSuppliesInr}
                    onChange={(e) => setMasksAndSuppliesInr(Number(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-slate-400">One-Time Hardware (₹)</label>
                  <Input
                    type="number"
                    min={0}
                    value={oneTimeHardwareCostInr}
                    onChange={(e) => setOneTimeHardwareCostInr(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 flex items-center justify-between">
                <span>Monthly Recurring Total:</span>
                <span className="font-mono font-bold text-white">
                  {formatCurrencyINR(budgetResult.monthlyRecurringInr)} /{" "}
                  {formatCurrencyINR(household.monthlyBudgetINR)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Habit Tracker */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Daily Protection Habit Tracker ({completedTodayCount}/{habits.length} completed today)
              </CardTitle>
              <CardDescription>
                Track consistent low-exposure habits and review historical adherence
              </CardDescription>
            </div>
            <Badge variant="emerald">{today}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {habits.map((h) => {
                const doneToday = h.completedDates.includes(today);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => toggleHabitToday(h.id)}
                    className={`text-left flex items-start gap-3 rounded-lg border p-3.5 transition-colors cursor-pointer ${
                      doneToday
                        ? "border-emerald-500/45 bg-emerald-500/10"
                        : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                    }`}
                  >
                    {doneToday ? (
                      <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 text-xs">
                      <div className="font-medium text-white">{h.title}</div>
                      <div className="text-slate-400">
                        {h.estimatedExposureNote} · Total check-ins: {h.completedDates.length}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCustomHabit(newHabitTitle, "indoor");
                setNewHabitTitle("");
              }}
              className="flex gap-2"
            >
              <Input
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Add a custom household habit (e.g. damp-mop bedroom floor)"
                aria-label="New custom habit"
              />
              <Button type="submit" variant="secondary">
                <Plus className="h-4 w-4" />
                Add Habit
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
