import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Privacy &amp; Data Ownership
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            How household preferences, optional health considerations, and credentials are protected.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Minimal &amp; Optional Household Disclosure</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300 space-y-3 leading-relaxed">
            <p>
              AIRWISE never forces users to disclose medical conditions. All sensitivity flags in Family Protection onboarding are optional and include a &ldquo;Prefer not to specify&rdquo; option.
            </p>
            <p>
              When Supabase Auth is configured, personal household profiles, daily plans, room profiles, chat sessions, and habit logs are isolated per authenticated user via PostgreSQL Row Level Security (RLS) policies checking <code>auth.uid()</code>.
            </p>
            <p>
              When operating in local demonstration mode without Supabase credentials, configuration data stays inside your browser&apos;s <code>localStorage</code>.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
