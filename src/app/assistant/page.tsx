"use client";

import React, { useState } from "react";
import { AlertCircle, Send, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAirwise } from "@/hooks/use-airwise-state";
import type { AssistantChatStructuredResponse, PlanGenerationMetadata } from "@/types/ai";

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  text: string;
  structured?: AssistantChatStructuredResponse;
  metadata?: PlanGenerationMetadata;
}

const STARTER_QUESTIONS = [
  "Why is CPCB AQI not shown for an hourly modeled snapshot?",
  "When is the safest time window for our household walk or run today?",
  "How should we balance indoor purifier cost within our monthly budget?",
  "Compare Kolkata vs Delhi current modeled air quality and uncertainty.",
];

export default function AssistantPage() {
  const { activeCity, household } = useAirwise();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2 || sending) return;

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg].slice(-8).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          cityId: activeCity.id,
          household,
          history: nextHistory.slice(0, -1),
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        throw new Error(json.error?.message || "Assistant request failed.");
      }

      const structured = json.data.response as AssistantChatStructuredResponse;
      const metadata = json.data.metadata as PlanGenerationMetadata;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: structured.answer,
          structured,
          metadata,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assistant error.");
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5 max-w-4xl mx-auto">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              AIRWISE Intelligence Assistant
            </h1>
            <Badge variant="teal">Grounded JSON · Zod Validated</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Context: <strong>{activeCity.city}</strong> · Household: <strong>{household.name}</strong> (₹
            {household.monthlyBudgetINR.toLocaleString("en-IN")}/mo). Never invents readings or diagnoses.
          </p>
        </div>

        <Alert variant="info" title="Explainable AI Safeguards">
          Every answer receives live backend snapshots from Open-Meteo / OpenAQ, validates JSON outputs with Zod, distinguishes modeled estimates from station readings, and falls back to a deterministic grounded engine if GEMINI_API_KEY is unset.
        </Alert>

        <Card className="min-h-[420px] flex flex-col">
          <CardHeader className="border-b border-slate-800/80">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              Environmental Q&amp;A Session
            </CardTitle>
            <CardDescription>
              Ask about today&apos;s pollutants, AQI standards, commute timing, or indoor filtration
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between p-4 sm:p-5 space-y-4">
            <div className="space-y-4 overflow-y-auto max-h-[500px] pr-1">
              {messages.length === 0 ? (
                <div className="space-y-3 py-6">
                  <p className="text-xs text-slate-400 text-center">
                    Choose a grounded question to begin:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {STARTER_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="text-left rounded-lg border border-slate-800 bg-slate-900/70 hover:border-emerald-500/40 p-3 text-xs text-slate-200 transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-4 text-sm ${
                      msg.role === "user"
                        ? "bg-emerald-500/15 border border-emerald-500/30 ml-8 text-slate-100"
                        : "bg-slate-900/80 border border-slate-800 mr-4 text-slate-200 space-y-3"
                    }`}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      {msg.role === "user" ? "You" : "AIRWISE Intelligence"}
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>

                    {msg.structured ? (
                      <div className="space-y-2.5 pt-2 border-t border-slate-800 text-xs">
                        {msg.structured.keyTakeaways.length > 0 ? (
                          <div>
                            <div className="font-semibold text-emerald-300 mb-1">Key Takeaways</div>
                            <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                              {msg.structured.keyTakeaways.map((t, i) => (
                                <li key={i}>{t}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-400">
                          <div className="rounded bg-slate-950/60 p-2">
                            <span className="font-semibold text-slate-300">Data Basis:</span>{" "}
                            {msg.structured.dataBasis.join(" · ")}
                          </div>
                          <div className="rounded bg-slate-950/60 p-2">
                            <span className="font-semibold text-slate-300">Uncertainties:</span>{" "}
                            {msg.structured.uncertainties.join(" · ")}
                          </div>
                        </div>

                        {msg.structured.followUpSuggestions.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {msg.structured.followUpSuggestions.map((f, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => void sendMessage(f)}
                                className="rounded-full border border-slate-700 bg-slate-800/70 hover:border-teal-400 px-2.5 py-1 text-[11px] text-teal-300 cursor-pointer"
                              >
                                {f}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {msg.metadata ? (
                      <div className="text-[10px] text-slate-500 pt-1">
                        {msg.metadata.provider} · {msg.metadata.modelIdentifier} ·{" "}
                        {msg.metadata.usedFallback ? "Deterministic Fallback" : "Live LLM"}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            {error ? (
              <Alert variant="error">
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4" />
                  {error}
                </span>
              </Alert>
            ) : null}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex gap-2 pt-2 border-t border-slate-800/80"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask AIRWISE about ${activeCity.city} air quality, routines, or indoor safety...`}
                aria-label="Ask AIRWISE Intelligence"
              />
              <Button type="submit" disabled={sending || input.trim().length < 2}>
                <Send className="h-4 w-4" />
                {sending ? "Thinking..." : "Send"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
