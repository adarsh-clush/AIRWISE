"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CloudRain,
  Clock,
  Compass,
  Droplets,
  Info,
  Radio,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  Wind,
} from "lucide-react";
import { HourlyPollutantChart } from "@/components/charts/air-quality-charts";
import {
  FreshnessBadge,
  MeasurementTypeBadge,
  aqiBadgeVariant,
} from "@/components/dashboard/aqi-badges";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAirwise } from "@/hooks/use-airwise-state";
import { POLLUTANT_META } from "@/lib/environmental/normalize";
import { formatCurrencyINR, formatNumber, formatTimestamp } from "@/lib/utils";
import type { DailyProtectionPlan, PlanGenerationMetadata } from "@/types/ai";
import type { CityAirSnapshot, PollutantCode } from "@/types/environmental";

const POLLUTANT_ORDER: PollutantCode[] = ["pm25", "pm10", "no2", "so2", "o3", "co"];

export default function DashboardPage() {
  const { activeCity, savedCities, setActiveCity, household, savePlanRecord } = useAirwise();

  const [snapshot, setSnapshot] = useState<CityAirSnapshot | null>(null);
  const [savedSnapshots, setSavedSnapshots] = useState<CityAirSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [chartPollutant, setChartPollutant] = useState<"pm25" | "pm10" | "no2" | "o3" | "usAqi">("pm25");

  const [plan, setPlan] = useState<DailyProtectionPlan | null>(null);
  const [planMeta, setPlanMeta] = useState<PlanGenerationMetadata | null>(null);
  const [planLoading, setPlanLoading] = useState(false);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        cityId: activeCity.id,
        city: activeCity.city,
        lat: String(activeCity.latitude),
        lon: String(activeCity.longitude),
        timezone: activeCity.timezone,
      });
      const res = await fetch(`/api/air/current?${qs.toString()}`);
      const json = await res.json();
      if (!json.ok) {
        throw new Error(json.error?.message || "Failed to load environmental snapshot.");
      }
      setSnapshot(json.data as CityAirSnapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [activeCity]);

  const loadSavedCitiesComparison = useCallback(async () => {
    try {
      const ids = savedCities.map((c) => c.id).filter((id) => !id.startsWith("geo-")).slice(0, 6);
      if (ids.length === 0) return;
      const res = await fetch(`/api/air/cities?ids=${encodeURIComponent(ids.join(","))}`);
      const json = await res.json();
      if (json.ok) {
        setSavedSnapshots(json.data.cities as CityAirSnapshot[]);
      }
    } catch {
      // Non-blocking comparison widget
    }
  }, [savedCities]);

  const generatePlan = useCallback(async () => {
    setPlanLoading(true);
    try {
      const res = await fetch("/api/plans/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cityId: activeCity.id,
          household,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        const nextPlan = json.data.plan as DailyProtectionPlan;
        const nextMeta = json.data.metadata as PlanGenerationMetadata;
        setPlan(nextPlan);
        setPlanMeta(nextMeta);
        savePlanRecord({
          id: `plan-${Date.now()}`,
          plan: nextPlan,
          metadata: nextMeta,
          householdName: household.name,
          savedAt: new Date().toISOString(),
        });
      }
    } finally {
      setPlanLoading(false);
    }
  }, [activeCity.id, household, savePlanRecord]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  useEffect(() => {
    void loadSavedCitiesComparison();
  }, [loadSavedCitiesComparison]);

  useEffect(() => {
    void generatePlan();
  }, [generatePlan]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {activeCity.city} Command Center
              </h1>
              {snapshot ? (
                <>
                  <MeasurementTypeBadge type={snapshot.modeledCurrent.measurementType} />
                  <FreshnessBadge freshness={snapshot.modeledCurrent.dataFreshness} />
                </>
              ) : null}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              {activeCity.region ? `${activeCity.region}, ` : ""}
              {activeCity.country} · Coordinates {activeCity.latitude.toFixed(2)},{" "}
              {activeCity.longitude.toFixed(2)} · Household: {household.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void loadSnapshot()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh Data
            </Button>
            <Link href="/family">
              <Button variant="teal" size="sm">
                Edit Household
              </Button>
            </Link>
          </div>
        </div>

        {/* Warnings & Demonstration Fixture Notice */}
        {snapshot?.warnings.map((w, idx) => (
          <Alert key={idx} variant={snapshot.isDemonstrationFixture ? "warning" : "info"} title="Data Provenance Notice">
            {w}
          </Alert>
        ))}

        {error ? (
          <Alert variant="error" title="Environmental Provider Error">
            {error}
          </Alert>
        ) : null}

        {loading && !snapshot ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ) : snapshot ? (
          <>
            {/* Top Row: Explicit AQI Standards + Weather Context */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              {/* US EPA AQI */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      {snapshot.modeledCurrent.usAqi.standardLabel}
                    </span>
                    <Badge variant={aqiBadgeVariant(snapshot.modeledCurrent.usAqi.colorToken)}>
                      {snapshot.modeledCurrent.usAqi.category}
                    </Badge>
                  </div>
                  <div className="text-4xl font-bold font-mono text-white pt-1">
                    {snapshot.modeledCurrent.usAqi.value ?? "Unavailable"}
                  </div>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs text-slate-400">
                  <p>Provider: {snapshot.modeledCurrent.usAqi.provider}</p>
                  <p className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTimestamp(snapshot.modeledCurrent.timestamp, activeCity.timezone)}
                  </p>
                </CardContent>
              </Card>

              {/* European AQI */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      {snapshot.modeledCurrent.europeanAqi.standardLabel}
                    </span>
                    <Badge variant={aqiBadgeVariant(snapshot.modeledCurrent.europeanAqi.colorToken)}>
                      {snapshot.modeledCurrent.europeanAqi.category}
                    </Badge>
                  </div>
                  <div className="text-4xl font-bold font-mono text-white pt-1">
                    {snapshot.modeledCurrent.europeanAqi.value ?? "Unavailable"}
                  </div>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs text-slate-400">
                  <p>Provider: {snapshot.modeledCurrent.europeanAqi.provider}</p>
                  <p>Distinct 0–100+ EAQI scale (never relabeled as US or CPCB).</p>
                </CardContent>
              </Card>

              {/* India CPCB NAQI */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      {snapshot.modeledCurrent.cpcbAqi.standardLabel}
                    </span>
                    <Badge variant={aqiBadgeVariant(snapshot.modeledCurrent.cpcbAqi.colorToken)}>
                      {snapshot.modeledCurrent.cpcbAqi.eligibleForCPCB ? snapshot.modeledCurrent.cpcbAqi.category : "Not Calculable"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold font-mono text-slate-200 pt-2">
                    {snapshot.modeledCurrent.cpcbAqi.value ?? "Requires 24h Avg"}
                  </div>
                </CardHeader>
                <CardContent className="text-xs text-slate-400 leading-relaxed">
                  {snapshot.modeledCurrent.cpcbAqi.explanation}
                </CardContent>
              </Card>

              {/* Weather Context */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Weather Dispersion Context</CardTitle>
                  <CardDescription>{snapshot.weather.provider}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-emerald-400" />
                    <div>
                      <div className="text-slate-400">Temp</div>
                      <div className="font-mono font-semibold text-white">
                        {snapshot.weather.temperatureC !== null ? `${snapshot.weather.temperatureC} °C` : "Unavailable"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-teal-400" />
                    <div>
                      <div className="text-slate-400">Humidity</div>
                      <div className="font-mono font-semibold text-white">
                        {snapshot.weather.relativeHumidityPct !== null ? `${snapshot.weather.relativeHumidityPct}%` : "Unavailable"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wind className="h-4 w-4 text-lime-400" />
                    <div>
                      <div className="text-slate-400">Wind</div>
                      <div className="font-mono font-semibold text-white">
                        {snapshot.weather.windSpeedKmh !== null ? `${snapshot.weather.windSpeedKmh} km/h` : "Unavailable"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CloudRain className="h-4 w-4 text-sky-400" />
                    <div>
                      <div className="text-slate-400">Rain</div>
                      <div className="font-mono font-semibold text-white">
                        {snapshot.weather.precipitationMm !== null ? `${snapshot.weather.precipitationMm} mm` : "Unavailable"}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Pollutants Grid with Traceable Provenance */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-white">
                  Pollutant Concentrations (Modeled Grid Snapshot)
                </h2>
                <span className="text-xs text-slate-400">
                  Source: {snapshot.modeledCurrent.sourceReference}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {POLLUTANT_ORDER.map((code) => {
                  const m = snapshot.modeledCurrent.pollutants[code];
                  const meta = POLLUTANT_META[code];
                  const isMissing = m.numericValue === null;
                  return (
                    <Card key={code} className="bg-[#0b1320]">
                      <CardHeader className="p-4 pb-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-emerald-300">
                            {meta.formula}
                          </span>
                          <FreshnessBadge freshness={m.dataFreshness} />
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">{meta.label}</p>
                      </CardHeader>
                      <CardContent className="p-4 pt-2">
                        <div className="text-xl font-bold font-mono text-white">
                          {isMissing ? "Unavailable" : formatNumber(m.numericValue)}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {isMissing ? m.unavailableReason : `${m.unit} · 1h modeled`}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>

            {/* Charts + Measured Stations Separation */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle>48-Hour Modeled Trend</CardTitle>
                    <CardDescription>
                      Hourly forecast series from {snapshot.modeledCurrent.provider} ({activeCity.timezone})
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: "pm25", label: "PM₂.₅" },
                        { key: "pm10", label: "PM₁₀" },
                        { key: "no2", label: "NO₂" },
                        { key: "o3", label: "O₃" },
                        { key: "usAqi", label: "US AQI" },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.key}
                        size="sm"
                        variant={chartPollutant === opt.key ? "primary" : "secondary"}
                        onClick={() => setChartPollutant(opt.key)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent>
                  <HourlyPollutantChart
                    data={snapshot.hourlyForecast}
                    pollutantKey={chartPollutant}
                    label={chartPollutant === "usAqi" ? "US EPA AQI" : `${chartPollutant.toUpperCase()} (µg/m³)`}
                  />
                </CardContent>
              </Card>

              {/* Ground Monitoring Stations (Explicitly Separated from Modeled Data) */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Radio className="h-4 w-4 text-emerald-400" />
                      Ground Stations
                    </CardTitle>
                    <MeasurementTypeBadge type="measured_station" />
                  </div>
                  <CardDescription>
                    Measured station observations (OpenAQ v3) — separated from modeled grids
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {snapshot.stations.status === "missing_credentials" ? (
                    <Alert variant="warning" title="OPENAQ_API_KEY Not Configured">
                      {snapshot.stations.message}
                    </Alert>
                  ) : snapshot.stations.items.length === 0 ? (
                    <Alert variant="info" title="No Station Readings">
                      {snapshot.stations.message}
                    </Alert>
                  ) : (
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {snapshot.stations.items.map((st) => (
                        <div
                          key={st.id}
                          className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white truncate">{st.name}</span>
                            <FreshnessBadge freshness={st.dataFreshness} />
                          </div>
                          <p className="text-slate-400">
                            Updated: {formatTimestamp(st.lastUpdated, activeCity.timezone)}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {st.measurements.length > 0 ? (
                              st.measurements.map((m) => (
                                <Badge key={`${st.id}-${m.pollutant}`} variant="neutral">
                                  {m.pollutant.toUpperCase()}:{" "}
                                  {m.numericValue !== null ? `${m.numericValue} ${m.unit}` : "Unavailable"}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-slate-500">Latest sensor values unavailable</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* 5-Day Forecast Strip */}
            <Card>
              <CardHeader>
                <CardTitle>Five-Day Modeled Forecast &amp; Optimal Outdoor Windows</CardTitle>
                <CardDescription>
                  Modeled US EPA AQI ranges and lower-concentration windows ({activeCity.timezone})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {snapshot.fiveDayForecast.map((day) => (
                    <div
                      key={day.date}
                      className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5 space-y-2 text-xs"
                    >
                      <div className="font-semibold text-white">{day.date}</div>
                      <div className="text-slate-300">
                        US AQI:{" "}
                        <span className="font-mono text-emerald-300">
                          {day.minUsAqi ?? "–"} – {day.maxUsAqi ?? "–"}
                        </span>
                      </div>
                      <div className="text-slate-400">
                        Avg PM₂.₅:{" "}
                        <span className="font-mono text-slate-200">
                          {day.avgPm25 !== null ? `${day.avgPm25} µg/m³` : "Unavailable"}
                        </span>
                      </div>
                      <div className="pt-1 border-t border-slate-800 space-y-1">
                        <div className="text-emerald-400">Best window: {day.bestOutdoorWindow}</div>
                        <div className="text-amber-400">Peak hours: {day.peakHoursWindow}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Personalized Daily Protection Summary & Priority Actions */}
            <Card className="border-emerald-500/25">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                    Personalized Daily Protection Summary
                  </CardTitle>
                  <CardDescription>
                    Tailored for {household.name} · Budget {formatCurrencyINR(household.monthlyBudgetINR)}/month
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="teal"
                    size="sm"
                    onClick={() => void generatePlan()}
                    disabled={planLoading}
                  >
                    {planLoading ? "Generating..." : "Regenerate Plan"}
                  </Button>
                  <Link href="/family">
                    <Button variant="outline" size="sm">
                      Full Routine View
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {planLoading && !plan ? (
                  <Skeleton className="h-32" />
                ) : plan ? (
                  <>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {plan.dailyEnvironmentalSummary}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {plan.priorityPrecautions.slice(0, 4).map((item, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-white">{item.title}</span>
                            <Badge variant={item.priority === "high" ? "amber" : "emerald"}>
                              {item.priority}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-300">{item.action}</p>
                          <p className="text-[11px] text-slate-400 flex items-start gap-1">
                            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-teal-400" />
                            <span>{item.why}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                    {planMeta ? (
                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                        <span>Engine: {planMeta.provider} ({planMeta.modelIdentifier})</span>
                        <span>Standard cited: {plan.aqiStandardCited}</span>
                        <span>Est. action spend: {formatCurrencyINR(plan.estimatedExpenditureInr)}</span>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <Alert variant="warning">Could not generate daily protection summary.</Alert>
                )}
              </CardContent>
            </Card>

            {/* Saved City Comparison Strip */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-teal-400" />
                    Saved City Comparison (Same Standard: US EPA AQI)
                  </CardTitle>
                  <CardDescription>
                    Comparing modeled US EPA AQI and PM₂.₅ under the same provider &amp; 1-hour modeled window
                  </CardDescription>
                </div>
                <Link href="/cities">
                  <Button variant="outline" size="sm">
                    Open City Explorer
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {savedSnapshots.length === 0 ? (
                  <p className="text-xs text-slate-400">Loading saved city comparisons...</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {savedSnapshots.map((cs) => (
                      <button
                        key={cs.location.id}
                        type="button"
                        onClick={() => setActiveCity(cs.location)}
                        className="text-left rounded-lg border border-slate-800 bg-slate-900/60 hover:border-emerald-500/45 p-3.5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">{cs.location.city}</span>
                          <Badge variant={aqiBadgeVariant(cs.modeledCurrent.usAqi.colorToken)}>
                            US AQI {cs.modeledCurrent.usAqi.value ?? "N/A"}
                          </Badge>
                        </div>
                        <div className="mt-2 text-xs text-slate-400 flex justify-between">
                          <span>PM₂.₅: {formatNumber(cs.modeledCurrent.pollutants.pm25.numericValue)} µg/m³</span>
                          <span>{cs.isDemonstrationFixture ? "Fixture" : "Modeled"}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
