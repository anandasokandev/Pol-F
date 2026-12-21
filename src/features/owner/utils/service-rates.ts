import type { OwnerSettingsBundleResponse } from "@/features/owner/types/owner.types";

export interface ServiceRateRow {
  id: string;
  vehicleCategory: string;
  fuelType: string;
  bsStandard: string;
  charge: number;
  status: "Active" | "Inactive";
}

export interface ServiceRatesSectionData {
  rates?: ServiceRateRow[];
  centreRates?: Record<string, ServiceRateRow[]>;
  useOrgDefaultsByCentre?: Record<string, boolean>;
}

/**
 * Standard Kerala MVD / India PUC testing rates across vehicle categories and fuel types.
 */
export const DEFAULT_SERVICE_RATES: ServiceRateRow[] = [
  {
    id: "r-2w-petrol",
    vehicleCategory: "Two Wheeler",
    fuelType: "Petrol",
    bsStandard: "All BS Norms",
    charge: 80,
    status: "Active",
  },
  {
    id: "r-3w-petrol",
    vehicleCategory: "Three Wheeler",
    fuelType: "Petrol",
    bsStandard: "All BS Norms",
    charge: 80,
    status: "Active",
  },
  {
    id: "r-3w-cng",
    vehicleCategory: "Three Wheeler",
    fuelType: "CNG",
    bsStandard: "All BS Norms",
    charge: 80,
    status: "Active",
  },
  {
    id: "r-3w-lpg",
    vehicleCategory: "Three Wheeler",
    fuelType: "LPG",
    bsStandard: "All BS Norms",
    charge: 80,
    status: "Active",
  },
  {
    id: "r-3w-diesel",
    vehicleCategory: "Three Wheeler",
    fuelType: "Diesel",
    bsStandard: "All BS Norms",
    charge: 90,
    status: "Active",
  },
  {
    id: "r-lmv-petrol",
    vehicleCategory: "Car / LMV",
    fuelType: "Petrol",
    bsStandard: "All BS Norms",
    charge: 100,
    status: "Active",
  },
  {
    id: "r-lmv-cng",
    vehicleCategory: "Car / LMV",
    fuelType: "CNG",
    bsStandard: "All BS Norms",
    charge: 100,
    status: "Active",
  },
  {
    id: "r-lmv-lpg",
    vehicleCategory: "Car / LMV",
    fuelType: "LPG",
    bsStandard: "All BS Norms",
    charge: 100,
    status: "Active",
  },
  {
    id: "r-lmv-diesel",
    vehicleCategory: "Car / LMV",
    fuelType: "Diesel",
    bsStandard: "All BS Norms",
    charge: 110,
    status: "Active",
  },
  {
    id: "r-lcv-petrol",
    vehicleCategory: "Light Commercial Vehicle",
    fuelType: "Petrol",
    bsStandard: "All BS Norms",
    charge: 100,
    status: "Active",
  },
  {
    id: "r-lcv-cng",
    vehicleCategory: "Light Commercial Vehicle",
    fuelType: "CNG",
    bsStandard: "All BS Norms",
    charge: 100,
    status: "Active",
  },
  {
    id: "r-lcv-diesel",
    vehicleCategory: "Light Commercial Vehicle",
    fuelType: "Diesel",
    bsStandard: "All BS Norms",
    charge: 120,
    status: "Active",
  },
  {
    id: "r-hv-diesel",
    vehicleCategory: "Heavy Vehicle",
    fuelType: "Diesel",
    bsStandard: "All BS Norms",
    charge: 150,
    status: "Active",
  },
  {
    id: "r-hv-petrol",
    vehicleCategory: "Heavy Vehicle",
    fuelType: "Petrol",
    bsStandard: "All BS Norms",
    charge: 150,
    status: "Active",
  },
];

export function getServiceRatesSection(
  settingsData: OwnerSettingsBundleResponse | undefined
): ServiceRatesSectionData {
  const section = settingsData?.sections.find((s) => s.section_key === "service-rates");
  return (section?.data as ServiceRatesSectionData | undefined) ?? {};
}

export function getEffectiveServiceRates(
  settingsData: OwnerSettingsBundleResponse | undefined,
  centreId?: string
): ServiceRateRow[] {
  const data = getServiceRatesSection(settingsData);
  const orgRates =
    Array.isArray(data.rates) && data.rates.length > 0 ? data.rates : DEFAULT_SERVICE_RATES;

  if (!centreId || centreId === "default") {
    return orgRates;
  }

  const useOrgDefault = data.useOrgDefaultsByCentre?.[centreId] ?? true;
  if (useOrgDefault) {
    return orgRates;
  }

  const centreSpecific = data.centreRates?.[centreId];
  return Array.isArray(centreSpecific) && centreSpecific.length > 0 ? centreSpecific : orgRates;
}

export function resolveServiceRateFee(params: {
  settingsData: OwnerSettingsBundleResponse | undefined;
  centreId?: string;
  vehicleCategory: string;
  fuelType: string;
  bsNorm: string;
}): number | null {
  const { settingsData, centreId, vehicleCategory, fuelType, bsNorm } = params;
  const activeRates = getEffectiveServiceRates(settingsData, centreId).filter(
    (r) => r.status === "Active"
  );

  const normVehicle = vehicleCategory.trim().toLowerCase();
  const normFuel = fuelType.trim().toLowerCase();
  const normBs = bsNorm.trim().toLowerCase();

  // 1. Exact BS match
  const exact = activeRates.find(
    (r) =>
      r.vehicleCategory.trim().toLowerCase() === normVehicle &&
      r.fuelType.trim().toLowerCase() === normFuel &&
      r.bsStandard.trim().toLowerCase() === normBs
  );
  if (exact) return exact.charge;

  // 2. Wildcard BS match ("All BS Norms" or "BS IV & Above")
  const wildcard = activeRates.find(
    (r) =>
      r.vehicleCategory.trim().toLowerCase() === normVehicle &&
      r.fuelType.trim().toLowerCase() === normFuel &&
      (r.bsStandard.trim().toLowerCase() === "all bs norms" ||
        r.bsStandard.trim().toLowerCase() === "bs iv & above")
  );
  if (wildcard) return wildcard.charge;

  // 3. Fallback on vehicle category + fuel type
  const fallback = activeRates.find(
    (r) =>
      r.vehicleCategory.trim().toLowerCase() === normVehicle &&
      r.fuelType.trim().toLowerCase() === normFuel
  );
  return fallback ? fallback.charge : null;
}
