/**
 * Documented passenger-km greenhouse gas emission factors (kg CO2e per passenger-km)
 * Sources:
 * - India GHG Program (WRI India / CII / TERI) Transport Emission Factors
 * - UK DESNZ / DEFRA 2024 Conversion Factors for passenger travel (referenced where Indian urban transit parity applies)
 */
export const EMISSION_FACTORS_KG_CO2E_PER_PKM = {
  petrol_car: {
    factor: 0.171,
    label: "Petrol Car (solo occupancy ~1.2)",
    source: "DESNZ/DEFRA 2024 Medium Petrol Car adjusted for solo urban commute",
  },
  petrol_two_wheeler: {
    factor: 0.049,
    label: "Petrol Two-Wheeler",
    source: "India GHG Program Road Transport Emission Factors",
  },
  diesel_bus: {
    factor: 0.068,
    label: "Urban Diesel Bus (per passenger-km)",
    source: "India GHG Program Public Bus Average Occupancy",
  },
  auto_rickshaw: {
    factor: 0.062,
    label: "Auto-Rickshaw (CNG/Petrol average)",
    source: "India Urban Three-Wheeler Factor (WRI India)",
  },
  metro_rail: {
    factor: 0.028,
    label: "Urban Metro Rail",
    source: "India Grid-Adjusted Electric Rail Transit Factor",
  },
  electric_bus: {
    factor: 0.032,
    label: "Electric City Bus",
    source: "CEA India Grid Emission Factor (~0.716 kg/kWh) at typical load",
  },
  carpool_2x: {
    factor: 0.085,
    label: "Petrol Carpool (2 occupants)",
    source: "0.171 kg CO2e/km divided across 2 occupants",
  },
  cycling: {
    factor: 0.0,
    label: "Cycling (zero tailpipe operational)",
    source: "Zero operational tailpipe emissions",
  },
  walking: {
    factor: 0.0,
    label: "Walking (zero tailpipe operational)",
    source: "Zero operational tailpipe emissions",
  },
} as const;
