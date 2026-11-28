import React from "react";
import { Badge } from "@/components/ui/badge";
import type { AQIIndexSummary, DataFreshness, MeasurementType } from "@/types/environmental";

export function aqiBadgeVariant(
  token: AQIIndexSummary["colorToken"]
): "emerald" | "lime" | "amber" | "orange" | "rose" | "purple" | "neutral" {
  switch (token) {
    case "good":
      return "emerald";
    case "moderate":
      return "lime";
    case "sensitive":
      return "amber";
    case "unhealthy":
      return "orange";
    case "very-unhealthy":
      return "purple";
    case "hazardous":
      return "rose";
    default:
      return "neutral";
  }
}

export function MeasurementTypeBadge({ type }: { type: MeasurementType }) {
  switch (type) {
    case "measured_station":
      return <Badge variant="emerald">Measured Station</Badge>;
    case "modeled_forecast":
      return <Badge variant="teal">Modeled Forecast</Badge>;
    case "demonstration_fixture":
      return <Badge variant="amber">Demonstration Fixture</Badge>;
  }
}

export function FreshnessBadge({ freshness }: { freshness: DataFreshness }) {
  switch (freshness) {
    case "live":
      return <Badge variant="emerald">Fresh (≤90m)</Badge>;
    case "recent":
      return <Badge variant="teal">Recent (≤6h)</Badge>;
    case "stale":
      return <Badge variant="amber">Stale (&gt;6h)</Badge>;
    case "unavailable":
      return <Badge variant="neutral">Unavailable</Badge>;
  }
}
