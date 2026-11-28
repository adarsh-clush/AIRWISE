import type { RoomCalculationResult, RoomInput } from "@/types/indoor";

/**
 * Deterministic indoor air filtration & operating cost calculator.
 * Formulas:
 * - Floor Area (m2) = Length (m) * Width (m)
 * - Room Volume (m3) = Floor Area (m2) * Ceiling Height (m)
 * - Air Changes per Hour (ACH) = CADR (m3/h) / Room Volume (m3)
 * - Required CADR (m3/h) = Target ACH * Room Volume (m3)
 * - Monthly Electricity (kWh) = (Watts / 1000) * Operating Hours/Day * 30
 */
export function calculateIndoorAirMetrics(input: RoomInput): RoomCalculationResult {
  const lengthM = Math.max(1, input.lengthM);
  const widthM = Math.max(1, input.widthM);
  const ceilingHeightM = Math.max(1.8, input.ceilingHeightM);
  const targetAch = Math.max(1, input.targetAch);

  const floorAreaM2 = Number((lengthM * widthM).toFixed(2));
  const volumeM3 = Number((floorAreaM2 * ceilingHeightM).toFixed(2));
  const requiredCadrForTargetAchM3h = Math.round(targetAch * volumeM3);

  const effectiveCadr = input.hasPurifier && input.purifierCadrM3h > 0 ? input.purifierCadrM3h : 0;
  const calculatedAch =
    effectiveCadr > 0 ? Number((effectiveCadr / volumeM3).toFixed(2)) : 0;
  const cadrDeficitM3h = Math.max(0, requiredCadrForTargetAchM3h - effectiveCadr);

  let suitabilityLabel: RoomCalculationResult["suitabilityLabel"];
  if (!input.hasPurifier || effectiveCadr <= 0) {
    suitabilityLabel = "No Mechanical Filtration";
  } else if (calculatedAch >= targetAch) {
    suitabilityLabel = "Optimal";
  } else if (calculatedAch >= targetAch * 0.7) {
    suitabilityLabel = "Adequate";
  } else {
    suitabilityLabel = "Undersized";
  }

  const operatingHours = Math.min(24, Math.max(0, input.operatingHoursPerDay));
  const monthlyElectricityKwh =
    input.hasPurifier && effectiveCadr > 0
      ? Number(((Math.max(0, input.purifierPowerWatts) / 1000) * operatingHours * 30).toFixed(2))
      : 0;

  const monthlyElectricityCostInr = Number(
    (monthlyElectricityKwh * Math.max(0, input.electricityRateInrPerKwh)).toFixed(0)
  );

  const lifespanMonths = Math.max(1, input.filterLifespanMonths);
  const monthlyFilterAmortizedCostInr =
    input.hasPurifier && input.filterType !== "none"
      ? Number((Math.max(0, input.filterReplacementCostInr) / lifespanMonths).toFixed(0))
      : 0;

  const totalMonthlyOperatingCostInr =
    monthlyElectricityCostInr + monthlyFilterAmortizedCostInr;

  const maintenanceSuggestions: string[] = [];
  if (!input.hasPurifier) {
    maintenanceSuggestions.push(
      `If adding a purifier for this ${volumeM3} m³ room, target a rated CADR of at least ${requiredCadrForTargetAchM3h} m³/h for ${targetAch} ACH.`
    );
  } else {
    if (suitabilityLabel === "Undersized") {
      maintenanceSuggestions.push(
        `Current purifier delivers ${calculatedAch} ACH, leaving a ${cadrDeficitM3h} m³/h CADR gap against your ${targetAch} ACH target. Use it in a smaller bedroom or run higher fan speeds during peak pollution.`
      );
    }
    if (input.filterType === "basic_pre_filter") {
      maintenanceSuggestions.push(
        "A basic pre-filter does not capture fine PM₂.₅ efficiently; consider upgrading to True HEPA H13 if compatible."
      );
    } else if (input.filterType === "true_hepa_h13" || input.filterType === "hepa_h11") {
      maintenanceSuggestions.push(
        "Vacuum the washable outer pre-filter every 2–3 weeks to maintain airflow and avoid premature HEPA clogging; never wash the HEPA cartridge unless manufacturer-specified."
      );
    }
    if (input.filterType !== "activated_carbon_hepa") {
      maintenanceSuggestions.push(
        "Standard HEPA filters capture particulates (PM₂.₅/PM₁₀) but do not remove gaseous pollutants such as NO₂ or VOCs; an activated carbon stage is needed for gases."
      );
    }
  }

  if (input.ventilationCondition === "sealed_ac") {
    maintenanceSuggestions.push(
      "In sealed rooms with prolonged occupancy, monitor stuffiness/CO₂ buildup and open windows briefly only during cleaner outdoor hours."
    );
  } else if (input.ventilationCondition === "poor_ventilation") {
    maintenanceSuggestions.push(
      "Use kitchen/bathroom exhaust fans during cooking or cleaning to avoid trapping indoor combustion particles."
    );
  }

  const assumptions = [
    "Theoretical well-mixed room model: ACH = CADR (m³/h) ÷ Room Volume (m³).",
    "Electricity cost assumes steady power draw at the selected wattage over a 30-day month.",
    "Filter replacement cost is amortized linearly over the specified filter lifespan.",
    "Real-world effective ACH varies with fan speed, door/window leakage, and furniture placement.",
  ];

  const safetyNotes = [
    "Outdoor AQI is NOT a direct measurement of indoor air quality; indoor cooking, incense, smoking, and building ventilation strongly alter indoor levels.",
    "No portable air purifier removes every pollutant—HEPA targets particles, while gases like CO and NO₂ require source control, ventilation, or dedicated sorbents.",
    "Never seal a room completely when unvented combustion (gas stoves, kerosene heaters, coal/wood braziers) is operating due to carbon monoxide (CO) risk.",
  ];

  return {
    floorAreaM2,
    volumeM3,
    calculatedAch,
    requiredCadrForTargetAchM3h,
    cadrDeficitM3h,
    suitabilityLabel,
    monthlyElectricityKwh,
    monthlyElectricityCostInr,
    monthlyFilterAmortizedCostInr,
    totalMonthlyOperatingCostInr,
    maintenanceSuggestions,
    assumptions,
    safetyNotes,
  };
}
