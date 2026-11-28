import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { getServerEnv } from "@/lib/env";
import {
  AIRWISE_SYSTEM_PROMPT,
  type AIHealthStatus,
  type AIProvider,
  type ChatGenerationParams,
  type StructuredGenerationParams,
  type StructuredGenerationResult,
} from "@/lib/ai/provider";

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  return JSON.parse(candidate);
}

export class GeminiAIProvider implements AIProvider {
  readonly providerName = "Google Gemini";
  readonly modelIdentifier: string;

  constructor(modelOverride?: string) {
    const env = getServerEnv();
    this.modelIdentifier = modelOverride || env.GEMINI_MODEL || "gemini-2.5-flash";
  }

  private createClient(): GoogleGenAI {
    const apiKey = getServerEnv().GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }
    return new GoogleGenAI({ apiKey });
  }

  async generateStructuredResponse<TSchema extends z.ZodTypeAny>(
    params: StructuredGenerationParams<TSchema>
  ): Promise<StructuredGenerationResult<z.infer<TSchema>>> {
    const client = this.createClient();
    const fullPrompt = [
      params.userPrompt,
      "",
      "Return ONLY valid JSON matching this structure (no markdown commentary):",
      params.jsonSchemaHint,
    ].join("\n");

    const response = await client.models.generateContent({
      model: this.modelIdentifier,
      contents: fullPrompt,
      config: {
        systemInstruction: params.systemPrompt ?? AIRWISE_SYSTEM_PROMPT,
        temperature: params.temperature ?? 0.2,
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text ?? "";
    const parsedJson = extractJsonObject(rawText);
    const validated = params.schema.safeParse(parsedJson);

    if (!validated.success) {
      throw new Error(
        `Gemini structured response failed Zod validation: ${JSON.stringify(validated.error.issues)}`
      );
    }

    return {
      data: validated.data,
      modelIdentifier: this.modelIdentifier,
      provider: this.providerName,
      rawText,
    };
  }

  async generateChatResponse<TSchema extends z.ZodTypeAny>(
    params: ChatGenerationParams & { schema: TSchema; jsonSchemaHint: string }
  ): Promise<StructuredGenerationResult<z.infer<TSchema>>> {
    const historyTranscript =
      params.history.length > 0
        ? params.history
            .map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.content}`)
            .join("\n")
        : "No prior turns.";

    const userPrompt = [
      "VERIFIED BACKEND ENVIRONMENTAL & HOUSEHOLD SNAPSHOT (ONLY USE THESE FACTS):",
      params.contextSnapshotJson,
      "",
      "CONVERSATION HISTORY:",
      historyTranscript,
      "",
      `CURRENT USER QUESTION: ${params.userMessage}`,
    ].join("\n");

    return this.generateStructuredResponse({
      systemPrompt: params.systemPrompt ?? AIRWISE_SYSTEM_PROMPT,
      userPrompt,
      schema: params.schema,
      jsonSchemaHint: params.jsonSchemaHint,
      temperature: params.temperature ?? 0.25,
    });
  }

  async healthCheck(): Promise<AIHealthStatus> {
    const apiKey = getServerEnv().GEMINI_API_KEY;
    if (!apiKey) {
      return {
        available: false,
        provider: this.providerName,
        modelIdentifier: this.modelIdentifier,
        message:
          "GEMINI_API_KEY is not configured. Using deterministic grounded fallback engine.",
      };
    }

    return {
      available: true,
      provider: this.providerName,
      modelIdentifier: this.modelIdentifier,
      message: "Gemini API key configured on server.",
    };
  }
}

export function getAIProvider(): AIProvider {
  return new GeminiAIProvider();
}
