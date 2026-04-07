import type { Address, Coordinates } from "@/src/types/models";

export const CURRENT_LOCATION_ID = "current-location";
export const CURRENT_LOCATION_LABEL = "Current location";
export const MAX_SAVED_LOCATIONS = 3;

export type MapRegion = Coordinates & {
  latitudeDelta: number;
  longitudeDelta: number;
};

const DEFAULT_DELTA = {
  latitudeDelta: 0.0085,
  longitudeDelta: 0.0085,
};

export const DEFAULT_MAP_ZOOM_LEVEL = 17.2;
export const MIN_MAP_ZOOM_LEVEL = 15;
export const MAX_MAP_ZOOM_LEVEL = 19.5;

type ReverseGeocodeResult = Partial<{
  name: string | null;
  street: string | null;
  streetNumber: string | null;
  district: string | null;
  city: string | null;
  subregion: string | null;
  region: string | null;
}>;

export function toMapRegion(location: Coordinates): MapRegion {
  return {
    ...location,
    ...DEFAULT_DELTA,
  };
}

export function buildFineTunedAddress(
  source: Address,
  location: Coordinates,
  addressLine: string,
  area: string,
) {
  return {
    ...source,
    location,
    addressLine,
    area,
  };
}

export function formatReverseGeocodedAddress(
  result: ReverseGeocodeResult | undefined,
  fallbackLocation: Coordinates,
) {
  if (!result) {
    return fallbackAddressFromCoordinates(fallbackLocation);
  }

  const primaryParts = [result.name, result.streetNumber, result.street]
    .filter((part): part is string => typeof part === "string")
    .join(", ");
  const secondaryParts = [result.district, result.city, result.subregion, result.region]
    .filter(Boolean)
    .join(", ");

  return {
    addressLine: primaryParts || "Selected location",
    area: secondaryParts || "Selected area",
  };
}

export function fallbackAddressFromCoordinates(location: Coordinates) {
  return {
    addressLine: "Selected location",
    area: "Selected area",
  };
}

export function isLocationPlaceholderAddress(address: Pick<Address, "addressLine" | "area">) {
  const normalizedLine = address.addressLine.trim().toLowerCase();
  const normalizedArea = address.area.trim().toLowerCase();

  return (
    normalizedLine === "finding your current location..." ||
    normalizedLine === "current location" ||
    normalizedLine === "selected location" ||
    normalizedLine === "pinned spot" ||
    normalizedArea === "checking gps" ||
    normalizedArea === "selected area" ||
    normalizedArea === "current area"
  );
}

export function hasMeaningfulLocationAddress(
  address: Pick<Address, "addressLine" | "area">,
) {
  return (
    !isLocationPlaceholderAddress(address) &&
    address.addressLine.trim().length > 0 &&
    address.area.trim().length > 0
  );
}

export function getAddressMetaLine(address: Pick<Address, "area" | "landmark">) {
  const parts = [address.landmark?.trim(), address.area.trim()].filter(Boolean);
  return parts.join(" • ");
}

export function createCurrentLocationPlaceholder(location: Coordinates): Address {
  return {
    id: CURRENT_LOCATION_ID,
    label: CURRENT_LOCATION_LABEL,
    addressLine: "Finding your current location...",
    area: "Checking GPS",
    location,
  };
}

export function createCurrentLocationAddress(
  location: Coordinates,
  addressLine: string,
  area: string,
): Address {
  return {
    id: CURRENT_LOCATION_ID,
    label: CURRENT_LOCATION_LABEL,
    addressLine,
    area,
    location,
  };
}

export function createSavedLocationLabel(existingCount: number) {
  return `Saved ${existingCount + 1}`;
}
