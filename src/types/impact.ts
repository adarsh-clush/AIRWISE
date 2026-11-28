export interface ExposureMicroenvironment {
  label: string;
  concentrationUgM3: number;
  durationHours: number;
  sourceNote: string;
}

export interface ExposureComparisonResult {
  baselineProxyUgM3Hours: number;
  improvedProxyUgM3Hours: number;
  deltaUgM3Hours: number;
  relativeChangePercent: number;
  methodologyLabel: string;
  disclaimer: string;
  breakdown: Array<{
    label: string;
    baselineContribution: number;
    improvedContribution: number;
  }>;
}

export interface CommuteEmissionsInput {
  oneWayDistanceKm: number;
  tripsPerWeek: number;
  fromMode: "petrol_car" | "petrol_two_wheeler" | "diesel_bus" | "auto_rickshaw";
  toMode: "metro_rail" | "electric_bus" | "cycling" | "walking" | "carpool_2x";
}

export interface CommuteEmissionsResult {
  weeklyBaselineKgCo2e: number;
  weeklyAlternativeKgCo2e: number;
  weeklySavingsKgCo2e: number;
  annualizedSavingsKgCo2e: number;
  assumptions: string[];
}

export interface BudgetSimulationInput {
  monthlyBudgetInr: number;
  electricityCostInr: number;
  filterAmortizedInr: number;
  masksAndSuppliesInr: number;
  oneTimeHardwareCostInr: number;
}

export interface BudgetSimulationResult {
  monthlyRecurringInr: number;
  oneTimeCostsInr: number;
  budgetRemainingInr: number;
  utilizationPercent: number;
  withinBudget: boolean;
}

export interface ActionHabitItem {
  id: string;
  title: string;
  category: "outdoor" | "commute" | "indoor" | "sustainable";
  completedDates: string[];
  estimatedExposureNote: string;
}
