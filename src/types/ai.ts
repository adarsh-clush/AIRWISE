import { z } from "zod";

export const RoutineSlotSchema = z.object({
  window: z.string(),
  guidance: z.string(),
  rationale: z.string(),
});

export const PriorityPrecautionSchema = z.object({
  title: z.string(),
  priority: z.enum(["high", "medium", "low"]),
  category: z.enum(["outdoor", "commute", "indoor", "budget", "monitoring"]),
  action: z.string(),
  why: z.string(),
  estimatedCostInr: z.number().min(0),
});

export const DailyProtectionPlanSchema = z.object({
  planDate: z.string(),
  city: z.string(),
  aqiStandardCited: z.string(),
  dailyEnvironmentalSummary: z.string(),
  priorityPrecautions: z.array(PriorityPrecautionSchema).min(1).max(8),
  morningRoutine: RoutineSlotSchema,
  afternoonRoutine: RoutineSlotSchema,
  eveningRoutine: RoutineSlotSchema,
  outdoorActivitySuggestions: z.array(z.string()).min(1).max(6),
  commuteSuggestions: z.array(z.string()).min(1).max(6),
  indoorProtectionSuggestions: z.array(z.string()).min(1).max(6),
  sustainableSwaps: z.array(z.string()).min(1).max(6),
  estimatedExpenditureInr: z.number().min(0),
  dataLimitations: z.array(z.string()).min(1),
});

export type DailyProtectionPlan = z.infer<typeof DailyProtectionPlanSchema>;

export interface PlanGenerationMetadata {
  provider: string;
  modelIdentifier: string;
  promptVersion: string;
  generatedAt: string;
  usedFallback: boolean;
  fallbackReason?: string;
  supportingSources: string[];
}

export const AssistantChatResponseSchema = z.object({
  answer: z.string().min(1),
  keyTakeaways: z.array(z.string()).max(5),
  dataBasis: z.array(z.string()).min(1),
  uncertainties: z.array(z.string()).min(1),
  followUpSuggestions: z.array(z.string()).max(4),
});

export type AssistantChatStructuredResponse = z.infer<typeof AssistantChatResponseSchema>;
