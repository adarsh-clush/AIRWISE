import { EMISSION_FACTORS_KG_CO2E_PER_PKM } from "@/config/emissions";
import type {
  BudgetSimulationInput,
  BudgetSimulationResult,
  CommuteEmissionsInput,
  CommuteEmissionsResult,
  ExposureComparisonResult,
  ExposureMicroenvironment,
} from "@/types/impact";

/**
 * Educational time-weighted exposure proxy:
 *   E = SUM(Ci * ti)
 * Units: ug*h/m3.
 * Explicitly NOT a medical dose or clinical health risk prediction.
 */
export function calculateExposureProxy(params: {
  baseline: ExposureMicroenvironment[];
  improved: ExposureMicroenvironment[];
}): ExposureComparisonResult {
  const sumProxy = (items: ExposureMicroenvironment[]) =>
    items.reduce(
      (acc, item) => acc + Math.max(0, item.concentrationUgM3) * Math.max(0, item.durationHours),
      0
    );

  const baselineProxyUgM3Hours = Number(sumProxy(params.baseline).toFixed(1));
  const improvedProxyUgM3Hours = Number(sumProxy(params.improved).toFixed(1));
  const deltaUgM3Hours = Number((baselineProxyUgM3Hours - improvedProxyUgM3Hours).toFixed(1));
  const relativeChangePercent =
    baselineProxyUgM3Hours > 0
      ? Number(((deltaUgM3Hours / baselineProxyUgM3Hours) * 100).toFixed(1))
      : 0;

  const maxLen = Math.max(params.baseline.length, params.improved.length);
  const breakdown: ExposureComparisonResult["breakdown"] = [];
  for (let i = 0; i < maxLen; i++) {
    const b = params.baseline[i];
    const imp = params.improved[i];
    breakdown.push({
      label: b?.label ?? imp?.label ?? `Segment ${i + 1}`,
      baselineContribution: b
        ? Number((Math.max(0, b.concentrationUgM3) * Math.max(0, b.durationHours)).toFixed(1))
        : 0,
      improvedContribution: imp
        ? Number((Math.max(0, imp.concentrationUgM3) * Math.max(0, imp.durationHours)).toFixed(1))
        : 0,
    });
  }

  return {
    baselineProxyUgM3Hours,
    improvedProxyUgM3Hours,
    deltaUgM3Hours,
    relativeChangePercent,
    methodologyLabel: "Time-Weighted Concentration Proxy: E = Σ(Cᵢ × tᵢ) in µg·h/m³",
    disclaimer:
      "Educational exposure proxy only. Assumes user-supplied microenvironment concentrations and durations; does not represent inhaled biological dose or guarantee health outcomes.",
    breakdown,
  };
}

/**
 * Deterministic commute tailpipe/grid CO2e difference using documented emission factors.
 */
export function calculateCommuteEmissions(input: CommuteEmissionsInput): CommuteEmissionsResult {
  const distanceKm = Math.max(0, input.oneWayDistanceKm);
  const tripsPerWeek = Math.max(0, input.tripsPerWeek);
  const weeklyDistanceKm = distanceKm * tripsPerWeek;

  const fromFactor = EMISSION_FACTORS_KG_CO2E_PER_PKM[input.fromMode];
  const toFactor = EMISSION_FACTORS_KG_CO2E_PER_PKM[input.toMode];

  const weeklyBaselineKgCo2e = Number((weeklyDistanceKm * fromFactor.factor).toFixed(2));
  const weeklyAlternativeKgCo2e = Number((weeklyDistanceKm * toFactor.factor).toFixed(2));
  const weeklySavingsKgCo2e = Number((weeklyBaselineKgCo2e - weeklyAlternativeKgCo2e).toFixed(2));
  const annualizedSavingsKgCo2e = Number((weeklySavingsKgCo2e * 50).toFixed(1));

  return {
    weeklyBaselineKgCo2e,
    weeklyAlternativeKgCo2e,
    weeklySavingsKgCo2e,
    annualizedSavingsKgCo2e,
    assumptions: [
      `Weekly distance: ${distanceKm} km × ${tripsPerWeek} trips = ${weeklyDistanceKm.toFixed(1)} km/week (50 active weeks/year).`,
      `Baseline factor (${fromFactor.label}): ${fromFactor.factor} kg CO₂e/pkm (${fromFactor.source}).`,
      `Alternative factor (${toFactor.label}): ${toFactor.factor} kg CO₂e/pkm (${toFactor.source}).`,
    ],
  };
}

export function calculateBudgetUtilization(input: BudgetSimulationInput): BudgetSimulationResult {
  const monthlyRecurringInr = Math.round(
    Math.max(0, input.electricityCostInr) +
      Math.max(0, input.filterAmortizedInr) +
      Math.max(0, input.masksAndSuppliesInr)
  );
  const oneTimeCostsInr = Math.round(Math.max(0, input.oneTimeHardwareCostInr));
  const budget = Math.max(0, input.monthlyBudgetInr);
  const budgetRemainingInr = budget - monthlyRecurringInr;
  const utilizationPercent =
    budget > 0 ? Number(((monthlyRecurringInr / budget) * 100).toFixed(1)) : 0;

  return {
    monthlyRecurringInr,
    oneTimeCostsInr,
    budgetRemainingInr,
    utilizationPercent,
    withinBudget: monthlyRecurringInr <= budget,
  };
}
