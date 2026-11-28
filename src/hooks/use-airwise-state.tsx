"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_CITY, INDIAN_DEMO_CITIES } from "@/config/cities";
import { DEMO_PROFILE_PRESETS } from "@/config/demo-profiles";
import type { DailyProtectionPlan, PlanGenerationMetadata } from "@/types/ai";
import type { CityLocation } from "@/types/environmental";
import type { HouseholdProfile } from "@/types/household";
import type { ActionHabitItem } from "@/types/impact";

export interface StoredPlanRecord {
  id: string;
  plan: DailyProtectionPlan;
  metadata: PlanGenerationMetadata;
  householdName: string;
  savedAt: string;
}

export interface NotificationPrefs {
  highAqiAlertThreshold: number;
  dailyMorningDigest: boolean;
  staleDataWarnings: boolean;
}

interface AirwiseContextValue {
  activeCity: CityLocation;
  setActiveCity: (city: CityLocation) => void;
  savedCities: CityLocation[];
  addSavedCity: (city: CityLocation) => void;
  removeSavedCity: (cityId: string) => void;
  household: HouseholdProfile;
  setHousehold: (profile: HouseholdProfile) => void;
  applyDemoPreset: (presetId: string) => void;
  savedPlans: StoredPlanRecord[];
  savePlanRecord: (record: StoredPlanRecord) => void;
  habits: ActionHabitItem[];
  toggleHabitToday: (habitId: string) => void;
  addCustomHabit: (title: string, category: ActionHabitItem["category"]) => void;
  notifications: NotificationPrefs;
  setNotifications: (prefs: NotificationPrefs) => void;
  hydrated: boolean;
}

const DEFAULT_HABITS: ActionHabitItem[] = [
  {
    id: "hab-window-timing",
    title: "Cross-ventilate only during lowest modeled PM₂.₅ window",
    category: "indoor",
    completedDates: [],
    estimatedExposureNote: "Reduces infiltration during morning/evening boundary-layer peaks",
  },
  {
    id: "hab-kitchen-exhaust",
    title: "Run kitchen exhaust during all stove cooking",
    category: "indoor",
    completedDates: [],
    estimatedExposureNote: "Controls indoor cooking PM₂.₅ & NO₂ peaks at source",
  },
  {
    id: "hab-n95-commute",
    title: "Wear fitted N95/FFP2 respirator on high-traffic road segments",
    category: "commute",
    completedDates: [],
    estimatedExposureNote: "Reduces inhaled roadside particulate load during commute",
  },
  {
    id: "hab-transit-swap",
    title: "Choose metro/bus/walk over solo petrol vehicle for short trips",
    category: "sustainable",
    completedDates: [],
    estimatedExposureNote: "Cuts per-km tailpipe emissions using documented factors",
  },
];

const STORAGE_KEYS = {
  activeCity: "airwise:activeCity:v1",
  savedCities: "airwise:savedCities:v1",
  household: "airwise:household:v1",
  plans: "airwise:plans:v1",
  habits: "airwise:habits:v1",
  notifications: "airwise:notifications:v1",
};

const AirwiseContext = createContext<AirwiseContextValue | null>(null);

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function AirwiseProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [activeCity, setActiveCityState] = useState<CityLocation>(DEFAULT_CITY);
  const [savedCities, setSavedCities] = useState<CityLocation[]>(INDIAN_DEMO_CITIES.slice(0, 4));
  const [household, setHouseholdState] = useState<HouseholdProfile>(
    DEMO_PROFILE_PRESETS[0]!.profile
  );
  const [savedPlans, setSavedPlans] = useState<StoredPlanRecord[]>([]);
  const [habits, setHabits] = useState<ActionHabitItem[]>(DEFAULT_HABITS);
  const [notifications, setNotificationsState] = useState<NotificationPrefs>({
    highAqiAlertThreshold: 150,
    dailyMorningDigest: true,
    staleDataWarnings: true,
  });

  useEffect(() => {
    setActiveCityState(safeReadJson(STORAGE_KEYS.activeCity, DEFAULT_CITY));
    setSavedCities(safeReadJson(STORAGE_KEYS.savedCities, INDIAN_DEMO_CITIES.slice(0, 4)));
    setHouseholdState(safeReadJson(STORAGE_KEYS.household, DEMO_PROFILE_PRESETS[0]!.profile));
    setSavedPlans(safeReadJson(STORAGE_KEYS.plans, []));
    setHabits(safeReadJson(STORAGE_KEYS.habits, DEFAULT_HABITS));
    setNotificationsState(
      safeReadJson(STORAGE_KEYS.notifications, {
        highAqiAlertThreshold: 150,
        dailyMorningDigest: true,
        staleDataWarnings: true,
      })
    );
    setHydrated(true);
  }, []);

  const setActiveCity = useCallback((city: CityLocation) => {
    setActiveCityState(city);
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeCity, JSON.stringify(city));
    } catch {}
  }, []);

  const addSavedCity = useCallback((city: CityLocation) => {
    setSavedCities((prev) => {
      if (prev.some((c) => c.id === city.id || (c.city === city.city && Math.abs(c.latitude - city.latitude) < 0.05))) {
        return prev;
      }
      const next = [...prev, city];
      try {
        window.localStorage.setItem(STORAGE_KEYS.savedCities, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const removeSavedCity = useCallback((cityId: string) => {
    setSavedCities((prev) => {
      const next = prev.filter((c) => c.id !== cityId);
      try {
        window.localStorage.setItem(STORAGE_KEYS.savedCities, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const setHousehold = useCallback((profile: HouseholdProfile) => {
    setHouseholdState(profile);
    try {
      window.localStorage.setItem(STORAGE_KEYS.household, JSON.stringify(profile));
    } catch {}
  }, []);

  const applyDemoPreset = useCallback(
    (presetId: string) => {
      const preset = DEMO_PROFILE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setHousehold(preset.profile);
      const city = INDIAN_DEMO_CITIES.find((c) => c.id === preset.cityId);
      if (city) setActiveCity(city);
    },
    [setActiveCity, setHousehold]
  );

  const savePlanRecord = useCallback((record: StoredPlanRecord) => {
    setSavedPlans((prev) => {
      const next = [record, ...prev].slice(0, 12);
      try {
        window.localStorage.setItem(STORAGE_KEYS.plans, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleHabitToday = useCallback((habitId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setHabits((prev) => {
      const next = prev.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(today);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== today)
            : [...h.completedDates, today],
        };
      });
      try {
        window.localStorage.setItem(STORAGE_KEYS.habits, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const addCustomHabit = useCallback(
    (title: string, category: ActionHabitItem["category"]) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setHabits((prev) => {
        const next: ActionHabitItem[] = [
          ...prev,
          {
            id: `hab-${Date.now()}`,
            title: trimmed,
            category,
            completedDates: [],
            estimatedExposureNote: "User-defined daily protection habit",
          },
        ];
        try {
          window.localStorage.setItem(STORAGE_KEYS.habits, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    []
  );

  const setNotifications = useCallback((prefs: NotificationPrefs) => {
    setNotificationsState(prefs);
    try {
      window.localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(prefs));
    } catch {}
  }, []);

  return (
    <AirwiseContext.Provider
      value={{
        activeCity,
        setActiveCity,
        savedCities,
        addSavedCity,
        removeSavedCity,
        household,
        setHousehold,
        applyDemoPreset,
        savedPlans,
        savePlanRecord,
        habits,
        toggleHabitToday,
        addCustomHabit,
        notifications,
        setNotifications,
        hydrated,
      }}
    >
      {children}
    </AirwiseContext.Provider>
  );
}

export function useAirwise() {
  const ctx = useContext(AirwiseContext);
  if (!ctx) {
    throw new Error("useAirwise must be used inside <AirwiseProvider>.");
  }
  return ctx;
}
