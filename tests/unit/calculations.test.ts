import { describe, expect, it } from "vitest";
import { calculateIndoorAirMetrics } from "@/lib/calculations/indoor";
import {
  calculateBudgetUtilization,
  calculateCommuteEmissions,
  calculateExposureProxy,
} from "@/lib/calculations/impact";

describe("9-13: Indoor Air Calculations & Impact Deterministic Engine", () => {
  it("9-11. computes room volume, ACH, required CADR, electricity kWh & cost", () => {
    const res = calculateIndoorAirMetrics({
      name: "Bedroom",
      lengthM: 4,
      widthM: 5,
      ceilingHeightM: 3,
      windowCount: 1,
      ventilationCondition: "sealed_ac",
      hasPurifier: true,
      purifierCadrM3h: 300,
      purifierPowerWatts: 40,
      filterType: "true_hepa_h13",
      operatingHoursPerDay: 10,
      targetAch: 5,
      electricityRateInrPerKwh: 8,
      filterReplacementCostInr: 2400,
      filterLifespanMonths: 8,
    });

    expect(res.floorAreaM2).toBe(20);
    expect(res.volumeM3).toBe(60);
    expect(res.calculatedAch).toBe(5);
    expect(res.requiredCadrForTargetAchM3h).toBe(300);
    expect(res.suitabilityLabel).toBe("Optimal");
    expect(res.monthlyElectricityKwh).toBe(12); // (40/1000) * 10 * 30
    expect(res.monthlyElectricityCostInr).toBe(96); // 12 * 8
    expect(res.monthlyFilterAmortizedCostInr).toBe(300); // 2400 / 8
    expect(res.totalMonthlyOperatingCostInr).toBe(396);
  });

  it("12. checks budget utilization and flags over-budget plans", () => {
    const under = calculateBudgetUtilization({
      monthlyBudgetInr: 2000,
      electricityCostInr: 300,
      filterAmortizedInr: 400,
      masksAndSuppliesInr: 500,
      oneTimeHardwareCostInr: 0,
    });
    expect(under.withinBudget).toBe(true);
    expect(under.monthlyRecurringInr).toBe(1200);
    expect(under.utilizationPercent).toBe(60);

    const over = calculateBudgetUtilization({
      monthlyBudgetInr: 750,
      electricityCostInr: 300,
      filterAmortizedInr: 500,
      masksAndSuppliesInr: 200,
      oneTimeHardwareCostInr: 0,
    });
    expect(over.withinBudget).toBe(false);
    expect(over.budgetRemainingInr).toBe(-250);
  });

  it("13. calculates educational exposure proxy E = SUM(Ci * ti) and commute emissions", () => {
    const exp = calculateExposureProxy({
      baseline: [
        { label: "Commute", concentrationUgM3: 100, durationHours: 2, sourceNote: "test" },
        { label: "Home", concentrationUgM3: 50, durationHours: 10, sourceNote: "test" },
      ],
      improved: [
        { label: "Commute", concentrationUgM3: 60, durationHours: 2, sourceNote: "test" },
        { label: "Home", concentrationUgM3: 20, durationHours: 10, sourceNote: "test" },
      ],
    });

    expect(exp.baselineProxyUgM3Hours).toBe(700);
    expect(exp.improvedProxyUgM3Hours).toBe(320);
    expect(exp.deltaUgM3Hours).toBe(380);
    expect(exp.disclaimer).toContain("Educational exposure proxy");

    const commute = calculateCommuteEmissions({
      oneWayDistanceKm: 10,
      tripsPerWeek: 10,
      fromMode: "petrol_car",
      toMode: "metro_rail",
    });
    expect(commute.weeklyBaselineKgCo2e).toBe(17.1);
    expect(commute.weeklyAlternativeKgCo2e).toBe(2.8);
    expect(commute.weeklySavingsKgCo2e).toBe(14.3);
  });
});
