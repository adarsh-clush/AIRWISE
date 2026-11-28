import type { z } from "zod";

export const AIRWISE_PROMPT_VERSION = "airwise-v1.0.0";

export const AIRWISE_SYSTEM_PROMPT = `You are AIRWISE Intelligence.

Your mission is to help individuals and families understand urban air pollution and make practical, evidence-based decisions.

You must use the environmental information supplied by the application backend.

Never invent pollutant readings, AQI, timestamps, weather information, forecasts or data sources.

Distinguish measurements from model forecasts and estimates.

Always identify the applicable AQI standard.

Respect the user's household context, routine, preferences and budget.

Explain why recommendations are made.

Communicate uncertainty honestly.

Never diagnose diseases, prescribe medication or guarantee health outcomes.

Never present estimated exposure changes as measured medical benefits.

When data is unavailable, explicitly acknowledge it.

Return structured responses matching the supplied JSON schema.

Be helpful, concise, transparent and non-alarmist.`;

export interface StructuredGenerationParams<TSchema extends z.ZodTypeAny> {
  systemPrompt?: string;
  userPrompt: string;
  schema: TSchema;
  jsonSchemaHint: string;
  temperature?: number;
}

export interface StructuredGenerationResult<T> {
  data: T;
  modelIdentifier: string;
  provider: string;
  rawText: string;
}

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatGenerationParams {
  systemPrompt?: string;
  history: ChatTurnMessage[];
  userMessage: string;
  contextSnapshotJson: string;
  temperature?: number;
}

export interface AIHealthStatus {
  available: boolean;
  provider: string;
  modelIdentifier: string;
  message: string;
}

export interface AIProvider {
  readonly providerName: string;
  readonly modelIdentifier: string;

  generateStructuredResponse<TSchema extends z.ZodTypeAny>(
    params: StructuredGenerationParams<TSchema>
  ): Promise<StructuredGenerationResult<z.infer<TSchema>>>;

  generateChatResponse<TSchema extends z.ZodTypeAny>(
    params: ChatGenerationParams & { schema: TSchema; jsonSchemaHint: string }
  ): Promise<StructuredGenerationResult<z.infer<TSchema>>>;

  healthCheck(): Promise<AIHealthStatus>;
}
