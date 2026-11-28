import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  FreshnessBadge,
  MeasurementTypeBadge,
} from "@/components/dashboard/aqi-badges";

describe("UI Provenance Badges", () => {
  it("renders distinct badges for measured vs modeled vs demonstration fixture", () => {
    render(
      <div>
        <MeasurementTypeBadge type="measured_station" />
        <MeasurementTypeBadge type="modeled_forecast" />
        <MeasurementTypeBadge type="demonstration_fixture" />
        <FreshnessBadge freshness="stale" />
      </div>
    );

    expect(screen.getByText("Measured Station")).toBeInTheDocument();
    expect(screen.getByText("Modeled Forecast")).toBeInTheDocument();
    expect(screen.getByText("Demonstration Fixture")).toBeInTheDocument();
    expect(screen.getByText(/Stale/i)).toBeInTheDocument();
  });
});
