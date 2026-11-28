"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BookmarkPlus, MapPin, Search, Trash2 } from "lucide-react";
import { CityPollutantComparisonChart } from "@/components/charts/air-quality-charts";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAirwise } from "@/hooks/use-airwise-state";
import { formatNumber, formatTimestamp } from "@/lib/utils";
import type { CityAirSnapshot, CityLocation } from "@/types/environmental";

const CityStationMap = dynamic(
  () => import("@/components/maps/city-station-map").then((m) => m.CityStationMap),
  {
    ssr: false,
    loading: () => <Skeleton className="h-80 sm:h-96 w-full" />,
  }
);

export default function CitiesPage() {
  const { activeCity, setActiveCity, savedCities, addSavedCity, removeSavedCity } =
    useAirwise();

  const [citySnapshots, setCitySnapshots] = useState<CityAirSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchWarning, setSearchWarning] = useState<string | null>(null);

  const loadCities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/air/cities");
      const json = await res.json();
      if (json.ok) {
        setCitySnapshots(json.data.cities as CityAirSnapshot[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCities();
  }, [loadCities]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    setSearchWarning(null);
    try {
      const res = await fetch(`/api/location/search?q=${encodeURIComponent(searchQuery.trim())}`);
      const json = await res.json();
      if (json.ok) {
        setSearchResults(json.data.results as CityLocation[]);
        setSearchWarning(json.data.warning ?? null);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleInspectCustomCity = async (loc: CityLocation) => {
    setActiveCity(loc);
    addSavedCity(loc);
    const qs = new URLSearchParams({
      cityId: loc.id,
      city: loc.city,
      lat: String(loc.latitude),
      lon: String(loc.longitude),
      timezone: loc.timezone,
    });
    const res = await fetch(`/api/air/current?${qs.toString()}`);
    const json = await res.json();
    if (json.ok) {
      const snap = json.data as CityAirSnapshot;
      setCitySnapshots((prev) => {
        if (prev.some((p) => p.location.id === snap.location.id)) return prev;
        return [...prev, snap];
      });
    }
  };

  const selectedSnapshot =
    citySnapshots.find((c) => c.location.id === activeCity.id) ?? citySnapshots[0] ?? null;

  const chartRows = citySnapshots.map((s) => ({
    city: s.location.city,
    pm25: s.modeledCurrent.pollutants.pm25.numericValue,
    pm10: s.modeledCurrent.pollutants.pm10.numericValue,
    no2: s.modeledCurrent.pollutants.no2.numericValue,
  }));

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            City Explorer &amp; Monitoring Map
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compare Indian cities under identical AQI standards, inspect nearby monitoring stations, and search additional locations.
          </p>
        </div>

        <Alert variant="info" title="Apples-to-Apples Comparison Policy">
          City-level Open-Meteo values are grid-scale modeled forecasts, not street-level station measurements. Index comparisons below align strictly on <strong>US EPA AQI (0–500)</strong> and <strong>European AQI (EAQI)</strong> across matching 1-hour modeled windows.
        </Alert>

        {/* Location Search + Saved Cities */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Search Any City or Town</CardTitle>
              <CardDescription>
                Powered by Open-Meteo Geocoding API (with local fallback when offline)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search e.g. Pune, Jaipur, Patna, Guwahati..."
                  aria-label="Search city or location"
                />
                <Button type="submit" disabled={searching}>
                  <Search className="h-4 w-4" />
                  {searching ? "Searching..." : "Search"}
                </Button>
              </form>
              {searchWarning ? <Alert variant="warning">{searchWarning}</Alert> : null}
              {searchResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {searchResults.map((loc) => (
                    <div
                      key={loc.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{loc.city}</div>
                        <div className="text-slate-400">
                          {loc.region ? `${loc.region}, ` : ""}
                          {loc.country} ({loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)})
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="teal"
                        onClick={() => void handleInspectCustomCity(loc)}
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Inspect &amp; Save
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Saved Cities ({savedCities.length})</CardTitle>
              <CardDescription>Click a saved city to focus dashboard &amp; map</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-56 overflow-y-auto">
              {savedCities.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setActiveCity(c)}
                    className="flex items-center gap-2 text-left font-medium text-slate-200 hover:text-emerald-400 cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{c.city}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedCity(c.id)}
                    aria-label={`Remove ${c.city} from saved cities`}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Interactive Leaflet Map */}
        <Card>
          <CardHeader>
            <CardTitle>Interactive City &amp; Station Map</CardTitle>
            <CardDescription>
              OpenStreetMap base tiles · Large markers: city-level modeled centers · Small teal markers: OpenAQ v3 ground stations (when configured)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading && citySnapshots.length === 0 ? (
              <Skeleton className="h-80 w-full" />
            ) : (
              <CityStationMap
                snapshots={citySnapshots}
                selectedCityId={selectedSnapshot?.location.id ?? activeCity.id}
                onSelectCity={(cityId) => {
                  const found = citySnapshots.find((s) => s.location.id === cityId);
                  if (found) setActiveCity(found.location);
                }}
              />
            )}
          </CardContent>
        </Card>

        {/* Pollutant Comparison Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Cross-City Pollutant Concentration Comparison</CardTitle>
            <CardDescription>
              PM₂.₅, PM₁₀, and NO₂ (µg/m³) across monitored cities
            </CardDescription>
          </CardHeader>
          <CardContent>
            {chartRows.length > 0 ? (
              <CityPollutantComparisonChart rows={chartRows} />
            ) : (
              <Skeleton className="h-64" />
            )}
          </CardContent>
        </Card>

        {/* Comparison Table with Full Provenance */}
        <Card>
          <CardHeader>
            <CardTitle>City Air Quality Provenance &amp; Index Table</CardTitle>
            <CardDescription>
              Explicitly separates US EPA AQI, European AQI, measurement type, provider, timestamp, and pollutant availability
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">City</th>
                  <th className="py-2.5 pr-4 font-medium">Provider &amp; Type</th>
                  <th className="py-2.5 pr-4 font-medium">US EPA AQI</th>
                  <th className="py-2.5 pr-4 font-medium">European AQI</th>
                  <th className="py-2.5 pr-4 font-medium">PM₂.₅ / PM₁₀</th>
                  <th className="py-2.5 pr-4 font-medium">Pollutants Available</th>
                  <th className="py-2.5 font-medium">Timestamp &amp; Freshness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {citySnapshots.map((snap) => {
                  const availableCount = Object.values(snap.modeledCurrent.pollutants).filter(
                    (p) => p.numericValue !== null
                  ).length;
                  return (
                    <tr
                      key={snap.location.id}
                      onClick={() => setActiveCity(snap.location)}
                      className="hover:bg-slate-900/60 cursor-pointer"
                    >
                      <td className="py-3 pr-4 font-semibold text-white">
                        {snap.location.city}
                      </td>
                      <td className="py-3 pr-4 space-y-1">
                        <div className="text-xs text-slate-300">{snap.modeledCurrent.provider}</div>
                        <MeasurementTypeBadge type={snap.modeledCurrent.measurementType} />
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={aqiBadgeVariant(snap.modeledCurrent.usAqi.colorToken)}>
                          {snap.modeledCurrent.usAqi.value ?? "N/A"} · {snap.modeledCurrent.usAqi.category}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={aqiBadgeVariant(snap.modeledCurrent.europeanAqi.colorToken)}>
                          {snap.modeledCurrent.europeanAqi.value ?? "N/A"} · {snap.modeledCurrent.europeanAqi.category}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-200">
                        {formatNumber(snap.modeledCurrent.pollutants.pm25.numericValue)} /{" "}
                        {formatNumber(snap.modeledCurrent.pollutants.pm10.numericValue)} µg/m³
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        {availableCount}/6 pollutants
                      </td>
                      <td className="py-3 space-y-1 text-xs">
                        <div className="text-slate-300">
                          {formatTimestamp(snap.modeledCurrent.timestamp, snap.location.timezone)}
                        </div>
                        <FreshnessBadge freshness={snap.modeledCurrent.dataFreshness} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
