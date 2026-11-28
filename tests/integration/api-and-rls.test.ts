import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase/server", () => ({
  getAuthenticatedUser: vi.fn(async () => ({ user: null, supabaseConfigured: true })),
  createSupabaseServerClient: vi.fn(async () => null),
}));

import { GET as getHousehold, POST as postHousehold } from "@/app/api/household/route";
import { GET as getActions, POST as postActions } from "@/app/api/actions/route";
import { POST as postFeedback } from "@/app/api/feedback/route";
import { POST as postIndoor } from "@/app/api/indoor/calculate/route";

describe("16-18: API Authentication, Database Ownership & Supabase RLS Verification", () => {
  it("16. rejects unauthenticated access to personal-data endpoints with 401", async () => {
    const res1 = await getHousehold();
    expect(res1.status).toBe(401);

    const res2 = await postHousehold(
      new NextRequest("http://localhost/api/household", {
        method: "POST",
        body: JSON.stringify({ name: "Test" }),
      })
    );
    expect(res2.status).toBe(401);

    const res3 = await getActions();
    expect(res3.status).toBe(401);

    const res4 = await postActions(
      new NextRequest("http://localhost/api/actions", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(res4.status).toBe(401);

    const res5 = await postFeedback(
      new NextRequest("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(res5.status).toBe(401);
  });

  it("validates indoor calculation API input and returns deterministic output", async () => {
    const invalidRes = await postIndoor(
      new NextRequest("http://localhost/api/indoor/calculate", {
        method: "POST",
        body: JSON.stringify({ name: "" }),
      })
    );
    expect(invalidRes.status).toBe(400);

    const validRes = await postIndoor(
      new NextRequest("http://localhost/api/indoor/calculate", {
        method: "POST",
        body: JSON.stringify({
          name: "Living Room",
          lengthM: 5,
          widthM: 4,
          ceilingHeightM: 3,
          windowCount: 2,
          ventilationCondition: "sealed_ac",
          hasPurifier: true,
          purifierCadrM3h: 300,
          purifierPowerWatts: 40,
          filterType: "true_hepa_h13",
          operatingHoursPerDay: 8,
          targetAch: 5,
          electricityRateInrPerKwh: 8,
          filterReplacementCostInr: 2400,
          filterLifespanMonths: 8,
        }),
      })
    );
    expect(validRes.status).toBe(200);
    const body = await validRes.json();
    expect(body.ok).toBe(true);
    expect(body.data.calculation.calculatedAch).toBe(5);
  });

  it("17-18. verifies SQL schema enables RLS, enforces ownership, and blocks user writes to environmental tables", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/202611260001_initial_schema.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");

    const requiredTables = [
      "profiles",
      "households",
      "household_members",
      "saved_locations",
      "air_observations",
      "air_forecasts",
      "daily_plans",
      "recommendations",
      "action_logs",
      "rooms",
      "purifier_profiles",
      "impact_estimates",
      "chat_sessions",
      "chat_messages",
      "user_feedback",
    ];

    for (const tbl of requiredTables) {
      expect(sql).toContain(`alter table public.${tbl} enable row level security;`);
    }

    // Ownership enforcement
    expect(sql).toContain("auth.uid() = owner_id");
    expect(sql).toContain("auth.uid() = user_id");

    // Environmental tables must only have SELECT policies, never user INSERT/UPDATE/DELETE
    expect(sql).toContain('create policy "air_observations_read_all" on public.air_observations\n  for select');
    expect(sql).not.toMatch(/on public\.air_observations\s+for (insert|update|delete|all)/i);
    expect(sql).not.toMatch(/on public\.air_forecasts\s+for (insert|update|delete|all)/i);
  });
});
