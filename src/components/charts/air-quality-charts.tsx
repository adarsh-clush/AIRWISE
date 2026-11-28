"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyAirPoint } from "@/types/environmental";

export function HourlyPollutantChart({
  data,
  pollutantKey = "pm25",
  label = "PM₂.₅ (µg/m³)",
}: {
  data: HourlyAirPoint[];
  pollutantKey?: "pm25" | "pm10" | "no2" | "o3" | "usAqi";
  label?: string;
}) {
  const sliced = data.slice(0, 48).map((pt) => ({
    timeLabel: pt.timestamp.slice(11, 16) || pt.timestamp,
    value: pt[pollutantKey],
    pm10: pt.pm10,
  }));

  if (sliced.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-400">
        Hourly forecast data is unavailable.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={sliced} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="airwiseEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis
            dataKey="timeLabel"
            stroke="#64748b"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            interval={5}
          />
          <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: "#94a3b8" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0d1624",
              borderColor: "#334155",
              borderRadius: "8px",
              fontSize: "12px",
              color: "#f1f5f9",
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name={label}
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#airwiseEmeraldGrad)"
            connectNulls={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CityPollutantComparisonChart({
  rows,
}: {
  rows: Array<{
    city: string;
    pm25: number | null;
    pm10: number | null;
    no2: number | null;
  }>;
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 12, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="city" stroke="#64748b" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: "#94a3b8" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0d1624",
              borderColor: "#334155",
              borderRadius: "8px",
              fontSize: "12px",
              color: "#f1f5f9",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
          <Bar dataKey="pm25" name="PM₂.₅ (µg/m³)" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="pm10" name="PM₁₀ (µg/m³)" fill="#14b8a6" radius={[4, 4, 0, 0]} />
          <Bar dataKey="no2" name="NO₂ (µg/m³)" fill="#a3e635" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
