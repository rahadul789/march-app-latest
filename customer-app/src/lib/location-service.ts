import * as Location from "expo-location";

import {
  CURRENT_LOCATION_ID,
  CURRENT_LOCATION_LABEL,
  createCurrentLocationAddress,
  fallbackAddressFromCoordinates,
  formatReverseGeocodedAddress,
} from "@/src/lib/location";
import type { Address, Coordinates } from "@/src/types/models";

const LOCATION_TIMEOUT_MS = 8000;

export async function getForegroundLocationPermission() {
  return Location.getForegroundPermissionsAsync();
}

export async function requestForegroundLocationPermission() {
  return Location.requestForegroundPermissionsAsync();
}

export async function getLocationServicesEnabled() {
  try {
    return await Location.hasServicesEnabledAsync();
  } catch {
    return true;
  }
}

export async function reverseGeocodeToAddress(
  coordinates: Coordinates,
  options?: {
    id?: string;
    label?: string;
  },
) {
  const fallback = fallbackAddressFromCoordinates(coordinates);

  try {
    const [resolvedLocation] = await Location.reverseGeocodeAsync(coordinates);
    const resolved = formatReverseGeocodedAddress(resolvedLocation, coordinates);

    return {
      id: options?.id ?? CURRENT_LOCATION_ID,
      label: options?.label ?? CURRENT_LOCATION_LABEL,
      location: coordinates,
      addressLine: resolved.addressLine,
      area: resolved.area,
    } satisfies Address;
  } catch {
    return {
      id: options?.id ?? CURRENT_LOCATION_ID,
      label: options?.label ?? CURRENT_LOCATION_LABEL,
      location: coordinates,
      addressLine: fallback.addressLine,
      area: fallback.area,
    } satisfies Address;
  }
}

export async function getDeviceLocationAddress(options?: { preferFresh?: boolean }) {
  const currentPosition = await getDeviceCoordinates(options);

  if (!currentPosition) {
    return null;
  }

  const coordinates = {
    latitude: currentPosition.latitude,
    longitude: currentPosition.longitude,
  };
  const resolvedAddress = await reverseGeocodeToAddress(coordinates, {
    id: CURRENT_LOCATION_ID,
    label: CURRENT_LOCATION_LABEL,
  });

  return createCurrentLocationAddress(
    coordinates,
    resolvedAddress.addressLine,
    resolvedAddress.area,
  );
}

export async function getDeviceCoordinates(options?: { preferFresh?: boolean }) {
  let lastKnownPosition: Location.LocationObject | null = null;

  try {
    lastKnownPosition = await Location.getLastKnownPositionAsync({
      requiredAccuracy: Location.LocationAccuracy.Balanced,
      maxAge: 3 * 60 * 1000,
    });
  } catch {
    lastKnownPosition = null;
  }

  const currentPosition = options?.preferFresh
    ? await getFreshPositionWithTimeout(lastKnownPosition)
    : (lastKnownPosition ?? (await getFreshPositionWithTimeout(null)));

  if (!currentPosition) {
    return null;
  }

  return {
    latitude: currentPosition.coords.latitude,
    longitude: currentPosition.coords.longitude,
  } satisfies Coordinates;
}

async function getFreshPositionWithTimeout(
  fallback: Location.LocationObject | null,
) {
  try {
    const currentPosition = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.LocationAccuracy.Balanced,
      }),
      createTimeoutPromise<Location.LocationObject | null>(LOCATION_TIMEOUT_MS, fallback),
    ]);

    return currentPosition ?? fallback;
  } catch {
    return fallback;
  }
}

function createTimeoutPromise<T>(timeoutMs: number, value: T) {
  return new Promise<T>((resolve) => {
    setTimeout(() => resolve(value), timeoutMs);
  });
}
