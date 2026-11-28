import { z } from "zod";

export const CoordinatesQuerySchema = z.object({
  cityId: z.string().trim().min(1).max(64).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

export const LocationSearchQuerySchema = z.object({
  q: z.string().trim().min(2).max(120),
  limit: z.coerce.number().int().min(1).max(15).default(8),
});

export const HouseholdMemberSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().trim().min(1).max(80),
  ageGroup: z.enum(["infant_toddler", "child", "teen", "adult", "older_adult"]),
  considerations: z
    .array(
      z.enum([
        "respiratory_sensitivity",
        "cardiovascular_sensitivity",
        "outdoor_worker_or_commuter",
        "regular_outdoor_exercise",
        "pregnant",
        "prefer_not_to_say",
      ])
    )
    .default([]),
  scheduleSummary: z.string().trim().max(200).default(""),
  commuteMode: z.enum([
    "walking",
    "cycling",
    "two_wheeler",
    "bus",
    "metro_rail",
    "car_ac",
    "auto_rickshaw",
    "work_from_home",
  ]),
  commuteMinutesPerDay: z.coerce.number().min(0).max(600),
  outdoorExerciseMinutes: z.coerce.number().min(0).max(480),
});

export const HouseholdProfileSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(120),
  cityId: z.string().trim().min(1).max(64),
  cityName: z.string().trim().min(1).max(120),
  monthlyBudgetINR: z.coerce.number().min(0).max(500000),
  preferredLanguage: z.enum(["en", "hi", "bn"]).default("en"),
  homeConfig: z.object({
    homeType: z.enum(["apartment", "independent_house", "hostel_pg", "shared_flat"]),
    ventilationType: z.enum(["natural_windows", "exhaust_fans", "split_ac", "mixed"]),
    hasAirPurifier: z.boolean(),
    hasKitchenExhaust: z.boolean(),
    nearMajorRoad: z.boolean(),
  }),
  members: z.array(HouseholdMemberSchema).min(1).max(15),
});

export const RoomInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(80),
  lengthM: z.coerce.number().min(1).max(50),
  widthM: z.coerce.number().min(1).max(50),
  ceilingHeightM: z.coerce.number().min(1.8).max(10),
  windowCount: z.coerce.number().int().min(0).max(20),
  ventilationCondition: z.enum([
    "sealed_ac",
    "partially_open",
    "cross_ventilated",
    "poor_ventilation",
  ]),
  hasPurifier: z.boolean(),
  purifierCadrM3h: z.coerce.number().min(0).max(3000),
  purifierPowerWatts: z.coerce.number().min(0).max(1000),
  filterType: z.enum([
    "true_hepa_h13",
    "hepa_h11",
    "activated_carbon_hepa",
    "basic_pre_filter",
    "none",
  ]),
  operatingHoursPerDay: z.coerce.number().min(0).max(24),
  targetAch: z.coerce.number().min(1).max(12),
  electricityRateInrPerKwh: z.coerce.number().min(0).max(50),
  filterReplacementCostInr: z.coerce.number().min(0).max(50000),
  filterLifespanMonths: z.coerce.number().min(1).max(60),
});

export const PlanGenerationRequestSchema = z.object({
  cityId: z.string().trim().min(1).max(64).default("kolkata"),
  household: HouseholdProfileSchema.optional(),
});

export const AssistantChatRequestSchema = z.object({
  message: z.string().trim().min(2).max(1500),
  cityId: z.string().trim().min(1).max(64).default("kolkata"),
  sessionId: z.string().optional(),
  household: HouseholdProfileSchema.optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(2000),
      })
    )
    .max(10)
    .default([]),
});

export const ImpactSimulateRequestSchema = z.object({
  baseline: z.array(
    z.object({
      label: z.string().min(1).max(80),
      concentrationUgM3: z.coerce.number().min(0).max(1500),
      durationHours: z.coerce.number().min(0).max(24),
      sourceNote: z.string().max(200).default("User scenario input"),
    })
  ),
  improved: z.array(
    z.object({
      label: z.string().min(1).max(80),
      concentrationUgM3: z.coerce.number().min(0).max(1500),
      durationHours: z.coerce.number().min(0).max(24),
      sourceNote: z.string().max(200).default("User scenario input"),
    })
  ),
  commute: z.object({
    oneWayDistanceKm: z.coerce.number().min(0).max(200),
    tripsPerWeek: z.coerce.number().min(0).max(30),
    fromMode: z.enum([
      "petrol_car",
      "petrol_two_wheeler",
      "diesel_bus",
      "auto_rickshaw",
    ]),
    toMode: z.enum([
      "metro_rail",
      "electric_bus",
      "cycling",
      "walking",
      "carpool_2x",
    ]),
  }),
  budget: z.object({
    monthlyBudgetInr: z.coerce.number().min(0).max(500000),
    electricityCostInr: z.coerce.number().min(0).max(100000),
    filterAmortizedInr: z.coerce.number().min(0).max(100000),
    masksAndSuppliesInr: z.coerce.number().min(0).max(100000),
    oneTimeHardwareCostInr: z.coerce.number().min(0).max(500000),
  }),
});

export const ActionLogCreateSchema = z.object({
  recommendationId: z.string().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  category: z.enum(["outdoor", "commute", "indoor", "sustainable"]),
  status: z.enum(["completed", "skipped"]).default("completed"),
});

export const FeedbackCreateSchema = z.object({
  feature: z.string().trim().min(1).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(""),
});
