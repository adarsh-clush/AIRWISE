"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { CityAirSnapshot } from "@/types/environmental";

export function CityStationMap({
  snapshots,
  selectedCityId,
  onSelectCity,
}: {
  snapshots: CityAirSnapshot[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [21.5, 79.0],
      zoom: 5,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    for (const snap of snapshots) {
      const isSelected = snap.location.id === selectedCityId;
      const aqi = snap.modeledCurrent.usAqi.value;
      const color =
        aqi === null
          ? "#64748b"
          : aqi <= 50
            ? "#10b981"
            : aqi <= 100
              ? "#a3e635"
              : aqi <= 150
                ? "#f59e0b"
                : aqi <= 200
                  ? "#f97316"
                  : "#ef4444";

      const cityMarker = L.circleMarker(
        [snap.location.latitude, snap.location.longitude],
        {
          radius: isSelected ? 12 : 9,
          color: isSelected ? "#ffffff" : color,
          weight: isSelected ? 2.5 : 1.5,
          fillColor: color,
          fillOpacity: 0.8,
        }
      );

      cityMarker.bindPopup(
        `<div style="color:#0f172a;font-size:12px;line-height:1.4">
          <strong>${snap.location.city}</strong><br/>
          US EPA AQI (Modeled): <strong>${aqi ?? "Unavailable"}</strong><br/>
          PM2.5: ${snap.modeledCurrent.pollutants.pm25.numericValue ?? "Unavailable"} µg/m³<br/>
          Type: ${snap.isDemonstrationFixture ? "Demonstration Fixture" : "City-level Modeled"}
        </div>`
      );
      cityMarker.on("click", () => onSelectCity(snap.location.id));
      cityMarker.addTo(group);

      // Add ground station markers if available
      for (const station of snap.stations.items) {
        const stMarker = L.circleMarker([station.latitude, station.longitude], {
          radius: 5,
          color: "#14b8a6",
          weight: 1.5,
          fillColor: "#0d9488",
          fillOpacity: 0.9,
        });
        stMarker.bindPopup(
          `<div style="color:#0f172a;font-size:12px;line-height:1.4">
            <strong>Station: ${station.name}</strong><br/>
            Provider: ${station.provider}<br/>
            Measurements: ${station.measurements.length}
          </div>`
        );
        stMarker.addTo(group);
      }
    }

    const active = snapshots.find((s) => s.location.id === selectedCityId);
    if (active) {
      map.setView([active.location.latitude, active.location.longitude], 6, {
        animate: true,
      });
    }
  }, [snapshots, selectedCityId, onSelectCity]);

  return (
    <div
      ref={containerRef}
      className="h-80 sm:h-96 w-full rounded-xl overflow-hidden border border-slate-800"
      aria-label="Interactive map of Indian monitoring cities and stations"
    />
  );
}
