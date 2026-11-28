import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DisclaimerPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Environmental &amp; Health Disclaimer
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Important scope boundaries for environmental guidance, indoor calculations, and exposure proxies.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Informational &amp; Decision-Support Purpose Only</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300 space-y-3 leading-relaxed">
            <p>
              AIRWISE provides environmental information, deterministic engineering estimates, and educational planning guidance. It is NOT a medical device and does NOT diagnose diseases, prescribe medication, or guarantee clinical health outcomes.
            </p>
            <p>
              Time-weighted exposure proxy calculations (<code>E = Σ(Cᵢ × tᵢ)</code>) are educational comparison metrics based on user-supplied assumptions, not biological dose measurements.
            </p>
            <p>
              Indoor Air Advisor calculations use a theoretical well-mixed room model (<code>ACH = CADR / Volume</code>). Outdoor AQI does not directly measure indoor air quality, and portable air purifiers do not remove every gaseous pollutant. Always follow local clinical advice for respiratory or cardiovascular conditions.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
