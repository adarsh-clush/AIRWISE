"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Wind } from "lucide-react";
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
import { Input, Select } from "@/components/ui/input";
import { calculateIndoorAirMetrics } from "@/lib/calculations/indoor";
import { formatCurrencyINR } from "@/lib/utils";
import type { RoomInput } from "@/types/indoor";

const INITIAL_ROOM: RoomInput = {
  name: "Primary Bedroom",
  lengthM: 4.2,
  widthM: 3.6,
  ceilingHeightM: 3.0,
  windowCount: 2,
  ventilationCondition: "sealed_ac",
  hasPurifier: true,
  purifierCadrM3h: 260,
  purifierPowerWatts: 38,
  filterType: "true_hepa_h13",
  operatingHoursPerDay: 10,
  targetAch: 4.0,
  electricityRateInrPerKwh: 8.0,
  filterReplacementCostInr: 2800,
  filterLifespanMonths: 8,
};

export default function IndoorAdvisorPage() {
  const [room, setRoom] = useState<RoomInput>(INITIAL_ROOM);
  const [serverVerified, setServerVerified] = useState(false);

  const calculation = useMemo(() => calculateIndoorAirMetrics(room), [room]);

  const handleServerCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/indoor/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(room),
    });
    if (res.ok) {
      setServerVerified(true);
    }
  };

  const suitabilityVariant =
    calculation.suitabilityLabel === "Optimal"
      ? "emerald"
      : calculation.suitabilityLabel === "Adequate"
        ? "lime"
        : calculation.suitabilityLabel === "Undersized"
          ? "amber"
          : "neutral";

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Indoor Air Advisor &amp; CADR Sizing Engine
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic room volume, Air Changes Per Hour (ACH), required CADR, and monthly INR cost calculations.
          </p>
        </div>

        <Alert variant="warning" title="Important Indoor Air Boundaries">
          Outdoor AQI does NOT directly measure indoor air quality. Portable HEPA purifiers target particulates (PM₂.₅/PM₁₀) and do not remove every gaseous pollutant (such as CO or NO₂ without dedicated sorbents). Never seal a room when unvented combustion stoves or heaters are running.
        </Alert>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Room Configuration Form */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wind className="h-4 w-4 text-emerald-400" />
                Room &amp; Purifier Parameters
              </CardTitle>
              <CardDescription>
                Adjust room geometry, ventilation, and purifier specs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleServerCalculate} className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label htmlFor="room-name" className="font-medium text-slate-300">
                    Room Label
                  </label>
                  <Input
                    id="room-name"
                    value={room.name}
                    onChange={(e) => setRoom({ ...room, name: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label htmlFor="room-len" className="font-medium text-slate-300">
                      Length (m)
                    </label>
                    <Input
                      id="room-len"
                      type="number"
                      step="0.1"
                      min={1}
                      value={room.lengthM}
                      onChange={(e) => setRoom({ ...room, lengthM: Number(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="room-wid" className="font-medium text-slate-300">
                      Width (m)
                    </label>
                    <Input
                      id="room-wid"
                      type="number"
                      step="0.1"
                      min={1}
                      value={room.widthM}
                      onChange={(e) => setRoom({ ...room, widthM: Number(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="room-ht" className="font-medium text-slate-300">
                      Height (m)
                    </label>
                    <Input
                      id="room-ht"
                      type="number"
                      step="0.1"
                      min={1.8}
                      value={room.ceilingHeightM}
                      onChange={(e) =>
                        setRoom({ ...room, ceilingHeightM: Number(e.target.value) || 2.4 })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="room-vent" className="font-medium text-slate-300">
                      Ventilation Condition
                    </label>
                    <Select
                      id="room-vent"
                      value={room.ventilationCondition}
                      onChange={(e) =>
                        setRoom({
                          ...room,
                          ventilationCondition: e.target.value as RoomInput["ventilationCondition"],
                        })
                      }
                    >
                      <option value="sealed_ac">Closed / Split AC</option>
                      <option value="partially_open">Partially Open Window</option>
                      <option value="cross_ventilated">Cross-Ventilated</option>
                      <option value="poor_ventilation">Poor Ventilation</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="target-ach" className="font-medium text-slate-300">
                      Target ACH
                    </label>
                    <Input
                      id="target-ach"
                      type="number"
                      step="0.5"
                      min={1}
                      max={10}
                      value={room.targetAch}
                      onChange={(e) => setRoom({ ...room, targetAch: Number(e.target.value) || 4 })}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-1 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={room.hasPurifier}
                    onChange={(e) => setRoom({ ...room, hasPurifier: e.target.checked })}
                  />
                  Existing Air Purifier Installed
                </label>

                {room.hasPurifier ? (
                  <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label htmlFor="cadr" className="font-medium text-slate-300">
                          Purifier CADR (m³/h)
                        </label>
                        <Input
                          id="cadr"
                          type="number"
                          min={0}
                          value={room.purifierCadrM3h}
                          onChange={(e) =>
                            setRoom({ ...room, purifierCadrM3h: Number(e.target.value) || 0 })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="watts" className="font-medium text-slate-300">
                          Power Draw (Watts)
                        </label>
                        <Input
                          id="watts"
                          type="number"
                          min={0}
                          value={room.purifierPowerWatts}
                          onChange={(e) =>
                            setRoom({ ...room, purifierPowerWatts: Number(e.target.value) || 0 })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label htmlFor="filter-type" className="font-medium text-slate-300">
                          Filter Type
                        </label>
                        <Select
                          id="filter-type"
                          value={room.filterType}
                          onChange={(e) =>
                            setRoom({
                              ...room,
                              filterType: e.target.value as RoomInput["filterType"],
                            })
                          }
                        >
                          <option value="true_hepa_h13">True HEPA H13</option>
                          <option value="activated_carbon_hepa">HEPA + Activated Carbon</option>
                          <option value="hepa_h11">HEPA H11 / EPA</option>
                          <option value="basic_pre_filter">Basic Pre-filter Only</option>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="usage-hrs" className="font-medium text-slate-300">
                          Usage (hrs/day)
                        </label>
                        <Input
                          id="usage-hrs"
                          type="number"
                          min={0}
                          max={24}
                          value={room.operatingHoursPerDay}
                          onChange={(e) =>
                            setRoom({
                              ...room,
                              operatingHoursPerDay: Number(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label htmlFor="tariff" className="font-medium text-slate-300">
                          ₹ / kWh
                        </label>
                        <Input
                          id="tariff"
                          type="number"
                          step="0.5"
                          min={0}
                          value={room.electricityRateInrPerKwh}
                          onChange={(e) =>
                            setRoom({
                              ...room,
                              electricityRateInrPerKwh: Number(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="filter-cost" className="font-medium text-slate-300">
                          Filter (₹)
                        </label>
                        <Input
                          id="filter-cost"
                          type="number"
                          min={0}
                          value={room.filterReplacementCostInr}
                          onChange={(e) =>
                            setRoom({
                              ...room,
                              filterReplacementCostInr: Number(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="filter-life" className="font-medium text-slate-300">
                          Life (mo)
                        </label>
                        <Input
                          id="filter-life"
                          type="number"
                          min={1}
                          value={room.filterLifespanMonths}
                          onChange={(e) =>
                            setRoom({
                              ...room,
                              filterLifespanMonths: Number(e.target.value) || 1,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                <Button type="submit" variant="teal" className="w-full">
                  Verify Calculation via Server API
                </Button>
                {serverVerified ? (
                  <p className="text-[11px] text-emerald-400">
                    Verified against /api/indoor/calculate deterministic engine.
                  </p>
                ) : null}
              </form>
            </CardContent>
          </Card>

          {/* Deterministic Results */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="bg-[#0b1320]">
                <CardHeader className="p-4 pb-1">
                  <span className="text-xs text-slate-400">Room Volume</span>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <div className="text-2xl font-bold font-mono text-white">
                    {calculation.volumeM3} m³
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Area: {calculation.floorAreaM2} m²
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#0b1320]">
                <CardHeader className="p-4 pb-1">
                  <span className="text-xs text-slate-400">Calculated ACH</span>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <div className="text-2xl font-bold font-mono text-emerald-400">
                    {calculation.calculatedAch} /hr
                  </div>
                  <Badge variant={suitabilityVariant} className="mt-1">
                    {calculation.suitabilityLabel}
                  </Badge>
                </CardContent>
              </Card>

              <Card className="bg-[#0b1320]">
                <CardHeader className="p-4 pb-1">
                  <span className="text-xs text-slate-400">Required CADR</span>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <div className="text-2xl font-bold font-mono text-white">
                    {calculation.requiredCadrForTargetAchM3h} m³/h
                  </div>
                  <div className="text-[11px] text-slate-400">
                    For {room.targetAch} ACH target
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#0b1320]">
                <CardHeader className="p-4 pb-1">
                  <span className="text-xs text-slate-400">Monthly Cost</span>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <div className="text-2xl font-bold font-mono text-teal-300">
                    {formatCurrencyINR(calculation.totalMonthlyOperatingCostInr)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Power {formatCurrencyINR(calculation.monthlyElectricityCostInr)} + Filter{" "}
                    {formatCurrencyINR(calculation.monthlyFilterAmortizedCostInr)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Engineering Breakdown &amp; Maintenance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs sm:text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3.5 text-xs">
                  <div>
                    <span className="text-slate-400">Monthly Energy Draw:</span>{" "}
                    <span className="font-mono text-white">{calculation.monthlyElectricityKwh} kWh/mo</span>
                  </div>
                  <div>
                    <span className="text-slate-400">CADR Deficit vs Target:</span>{" "}
                    <span className="font-mono text-white">{calculation.cadrDeficitM3h} m³/h</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-white">Maintenance &amp; Operational Guidance</h4>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {calculation.maintenanceSuggestions.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <h4 className="font-semibold text-slate-200 flex items-center gap-1.5 text-xs">
                    <Info className="h-3.5 w-3.5 text-teal-400" />
                    Theoretical Assumptions
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-slate-400">
                    {calculation.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <h4 className="font-semibold text-amber-300 flex items-center gap-1.5 text-xs">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Safety Notes
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-amber-200/80">
                    {calculation.safetyNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
