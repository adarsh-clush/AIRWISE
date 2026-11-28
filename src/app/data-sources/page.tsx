import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DataSourcesPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Environmental Data Sources &amp; AQI Standards
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            How AIRWISE retrieves, normalizes, and labels environmental data without fabricating observations.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>1. Open-Meteo Air Quality &amp; Weather APIs (Modeled)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300 space-y-2 leading-relaxed">
            <p>
              AIRWISE retrieves grid-scale modeled atmospheric pollutant concentrations (PM₂.₅, PM₁₀, NO₂, SO₂, O₃, CO), hourly 5-day forecasts, US EPA AQI, European AQI, and meteorological dispersion variables (temperature, humidity, wind, precipitation) from Open-Meteo.
            </p>
            <p className="text-xs text-slate-400">
              Every Open-Meteo record is explicitly tagged as <code>modeled_forecast</code> and is never presented as a physical street-level monitoring station measurement.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. OpenAQ API v3 (Measured Ground Stations)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300 space-y-2 leading-relaxed">
            <p>
              When <code>OPENAQ_API_KEY</code> is configured on the server, AIRWISE queries OpenAQ v3 locations, sensors, and latest measurements within 25 km of the selected city and tags them as <code>measured_station</code>.
            </p>
            <p className="text-xs text-slate-400">
              If <code>OPENAQ_API_KEY</code> is absent, AIRWISE explicitly displays a missing-credential notice rather than substituting modeled values.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3. India CPCB National AQI vs. US EPA AQI vs. European AQI</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300 space-y-2 leading-relaxed">
            <p>
              AIRWISE never converts or relabels one country&apos;s AQI scale into another. India&apos;s CPCB National AQI requires 24-hour averages for PM₂.₅, PM₁₀, NO₂, SO₂ (and 8-hour averages for O₃, CO) with at least 3 qualifying pollutants including PM₂.₅ or PM₁₀.
            </p>
            <p className="text-xs text-slate-400">
              When only 1-hour modeled snapshots are available, AIRWISE marks CPCB NAQI as not calculable with an explicit explanation and displays the provider&apos;s US EPA AQI and European AQI separately.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
