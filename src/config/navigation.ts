export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  iconName:
    | "activity"
    | "map"
    | "shield"
    | "wind"
    | "sparkles"
    | "barChart"
    | "settings";
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Command Center",
    shortLabel: "Command",
    description: "Live conditions, AQI standard breakdown, forecasts & priority actions",
    iconName: "activity",
  },
  {
    href: "/cities",
    label: "City Explorer",
    shortLabel: "Cities",
    description: "Multi-city comparison, Leaflet station map & pollutant benchmarks",
    iconName: "map",
  },
  {
    href: "/family",
    label: "Family Protection",
    shortLabel: "Family",
    description: "Household profile, daily schedules & budget-aware protection plans",
    iconName: "shield",
  },
  {
    href: "/indoor",
    label: "Indoor Air Advisor",
    shortLabel: "Indoor",
    description: "Room volume, ACH, CADR sizing & operating cost calculator",
    iconName: "wind",
  },
  {
    href: "/assistant",
    label: "AI Assistant",
    shortLabel: "Assistant",
    description: "Grounded Gemini environmental guidance & trend explanation",
    iconName: "sparkles",
  },
  {
    href: "/impact",
    label: "Impact Intelligence",
    shortLabel: "Impact",
    description: "Exposure proxy, sustainable commute & budget simulator",
    iconName: "barChart",
  },
  {
    href: "/settings",
    label: "Settings",
    shortLabel: "Settings",
    description: "Saved cities, alerts, data provenance & account preferences",
    iconName: "settings",
  },
];

export const FOOTER_LINKS = [
  { href: "/data-sources", label: "Data Sources" },
  { href: "/privacy", label: "Privacy" },
  { href: "/disclaimer", label: "Disclaimer" },
];
