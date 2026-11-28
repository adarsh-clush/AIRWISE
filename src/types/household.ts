export type AgeGroup = "infant_toddler" | "child" | "teen" | "adult" | "older_adult";

export type VulnerabilityFlag =
  | "respiratory_sensitivity"
  | "cardiovascular_sensitivity"
  | "outdoor_worker_or_commuter"
  | "regular_outdoor_exercise"
  | "pregnant"
  | "prefer_not_to_say";

export type CommuteMode =
  | "walking"
  | "cycling"
  | "two_wheeler"
  | "bus"
  | "metro_rail"
  | "car_ac"
  | "auto_rickshaw"
  | "work_from_home";

export interface HouseholdMember {
  id: string;
  displayName: string;
  ageGroup: AgeGroup;
  considerations: VulnerabilityFlag[];
  scheduleSummary: string;
  commuteMode: CommuteMode;
  commuteMinutesPerDay: number;
  outdoorExerciseMinutes: number;
}

export type VentilationType = "natural_windows" | "exhaust_fans" | "split_ac" | "mixed";

export interface HouseholdProfile {
  id: string;
  name: string;
  cityId: string;
  cityName: string;
  monthlyBudgetINR: number;
  preferredLanguage: "en" | "hi" | "bn";
  homeConfig: {
    homeType: "apartment" | "independent_house" | "hostel_pg" | "shared_flat";
    ventilationType: VentilationType;
    hasAirPurifier: boolean;
    hasKitchenExhaust: boolean;
    nearMajorRoad: boolean;
  };
  members: HouseholdMember[];
  updatedAt: string;
}

export interface DemoProfilePreset {
  id: string;
  title: string;
  subtitle: string;
  cityId: string;
  profile: HouseholdProfile;
  highlights: string[];
}
