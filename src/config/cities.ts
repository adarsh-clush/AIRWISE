import type { CityLocation } from "@/types/environmental";

export const INDIAN_DEMO_CITIES: CityLocation[] = [
  {
    id: "kolkata",
    city: "Kolkata",
    region: "West Bengal",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
    timezone: "Asia/Kolkata",
  },
  {
    id: "delhi",
    city: "Delhi",
    region: "NCT Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
    timezone: "Asia/Kolkata",
  },
  {
    id: "mumbai",
    city: "Mumbai",
    region: "Maharashtra",
    country: "India",
    latitude: 19.076,
    longitude: 72.8777,
    timezone: "Asia/Kolkata",
  },
  {
    id: "bengaluru",
    city: "Bengaluru",
    region: "Karnataka",
    country: "India",
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: "Asia/Kolkata",
  },
  {
    id: "chennai",
    city: "Chennai",
    region: "Tamil Nadu",
    country: "India",
    latitude: 13.0827,
    longitude: 80.2707,
    timezone: "Asia/Kolkata",
  },
  {
    id: "hyderabad",
    city: "Hyderabad",
    region: "Telangana",
    country: "India",
    latitude: 17.385,
    longitude: 78.4867,
    timezone: "Asia/Kolkata",
  },
];

export const DEFAULT_CITY = INDIAN_DEMO_CITIES[0]!;

export function findDemoCityById(id: string): CityLocation | undefined {
  return INDIAN_DEMO_CITIES.find((c) => c.id.toLowerCase() === id.toLowerCase());
}
