export type FilterType = "true_hepa_h13" | "hepa_h11" | "activated_carbon_hepa" | "basic_pre_filter" | "none";

export type VentilationCondition = "sealed_ac" | "partially_open" | "cross_ventilated" | "poor_ventilation";

export interface RoomInput {
  id?: string;
  name: string;
  lengthM: number;
  widthM: number;
  ceilingHeightM: number;
  windowCount: number;
  ventilationCondition: VentilationCondition;
  hasPurifier: boolean;
  purifierCadrM3h: number;
  purifierPowerWatts: number;
  filterType: FilterType;
  operatingHoursPerDay: number;
  targetAch: number;
  electricityRateInrPerKwh: number;
  filterReplacementCostInr: number;
  filterLifespanMonths: number;
}

export interface RoomCalculationResult {
  floorAreaM2: number;
  volumeM3: number;
  calculatedAch: number;
  requiredCadrForTargetAchM3h: number;
  cadrDeficitM3h: number;
  suitabilityLabel: "Optimal" | "Adequate" | "Undersized" | "No Mechanical Filtration";
  monthlyElectricityKwh: number;
  monthlyElectricityCostInr: number;
  monthlyFilterAmortizedCostInr: number;
  totalMonthlyOperatingCostInr: number;
  maintenanceSuggestions: string[];
  assumptions: string[];
  safetyNotes: string[];
}
