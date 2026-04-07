import type { Coordinates, OrderStatus } from "@/src/types/models";

export const TRACKING_NEARBY_DISTANCE_METERS = 260;
export const TRACKING_ARRIVED_DISTANCE_METERS = 80;

export type TrackingCameraBand = "far" | "mid" | "close" | "near" | "arrived";
export type TrackingViewportRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export function calculateDistanceMeters(
  from: Coordinates,
  to: Coordinates,
) {
  const earthRadiusMeters = 6_371_000;
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const startLatitude = toRadians(from.latitude);
  const endLatitude = toRadians(to.latitude);

  const a =
    Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2) +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(longitudeDelta / 2) *
      Math.sin(longitudeDelta / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusMeters * c;
}

export function getTrackingBaseProgress(status: OrderStatus) {
  switch (status) {
    case "placed":
      return 0.04;
    case "confirmed":
      return 0.08;
    case "preparing":
      return 0.14;
    case "picked_up":
      return 0.38;
    case "delivered":
      return 1;
    default:
      return 0.04;
  }
}

export function getTrackingCameraBand(distanceMeters: number): TrackingCameraBand {
  if (distanceMeters <= TRACKING_ARRIVED_DISTANCE_METERS) {
    return "arrived";
  }

  if (distanceMeters <= TRACKING_NEARBY_DISTANCE_METERS) {
    return "near";
  }

  if (distanceMeters <= 700) {
    return "close";
  }

  if (distanceMeters <= 1600) {
    return "mid";
  }

  return "far";
}

export function getTrackingEdgePadding(band: TrackingCameraBand) {
  switch (band) {
    case "arrived":
      return { top: 46, right: 40, bottom: 64, left: 40 };
    case "near":
      return { top: 54, right: 44, bottom: 72, left: 44 };
    case "close":
      return { top: 62, right: 52, bottom: 82, left: 52 };
    case "mid":
      return { top: 74, right: 62, bottom: 94, left: 62 };
    case "far":
    default:
      return { top: 88, right: 72, bottom: 112, left: 72 };
  }
}

export function getTrackingDynamicEdgePadding(distanceMeters: number) {
  const clampedDistance = Math.max(
    TRACKING_ARRIVED_DISTANCE_METERS,
    Math.min(distanceMeters, 1600),
  );
  const normalized =
    (clampedDistance - TRACKING_ARRIVED_DISTANCE_METERS) /
    (1600 - TRACKING_ARRIVED_DISTANCE_METERS);

  const horizontalPadding = Math.round(36 + normalized * 18);
  const verticalPadding = Math.round(48 + normalized * 20);

  return {
    top: verticalPadding,
    right: horizontalPadding,
    bottom: verticalPadding,
    left: horizontalPadding,
  };
}

export function getTrackingViewportRegion(
  riderLocation: Coordinates,
  customerLocation: Coordinates,
  distanceMeters: number,
): TrackingViewportRegion {
  const band = getTrackingCameraBand(distanceMeters);
  const focusProgress =
    band === "far"
      ? 0.5
      : band === "mid"
        ? 0.58
        : band === "close"
          ? 0.68
          : band === "near"
            ? 0.78
            : 0.88;
  const spanMultiplier =
    band === "far"
      ? 2.3
      : band === "mid"
        ? 1.9
        : band === "close"
          ? 1.55
          : band === "near"
            ? 1.32
            : 1.18;
  const minLatitudeDelta =
    band === "far"
      ? 0.014
      : band === "mid"
        ? 0.011
        : band === "close"
          ? 0.008
          : band === "near"
            ? 0.0052
            : 0.0036;
  const minLongitudeDelta =
    band === "far"
      ? 0.014
      : band === "mid"
        ? 0.011
        : band === "close"
          ? 0.008
          : band === "near"
            ? 0.0054
            : 0.0038;
  const center = interpolateCoordinate(
    riderLocation,
    customerLocation,
    focusProgress,
  );
  const latitudeSpan = Math.abs(customerLocation.latitude - riderLocation.latitude);
  const longitudeSpan = Math.abs(
    customerLocation.longitude - riderLocation.longitude,
  );

  return {
    latitude: center.latitude,
    longitude: center.longitude,
    latitudeDelta: Math.max(minLatitudeDelta, latitudeSpan * spanMultiplier),
    longitudeDelta: Math.max(minLongitudeDelta, longitudeSpan * spanMultiplier),
  };
}

export function interpolateCoordinate(
  start: Coordinates,
  end: Coordinates,
  progress: number,
): Coordinates {
  const safeProgress = Math.max(0, Math.min(progress, 1));

  return {
    latitude: start.latitude + (end.latitude - start.latitude) * safeProgress,
    longitude: start.longitude + (end.longitude - start.longitude) * safeProgress,
  };
}

export function offsetCoordinateByDistance(
  origin: Coordinates,
  distanceMeters: number,
  bearingDegrees: number,
): Coordinates {
  const earthRadiusMeters = 6_371_000;
  const angularDistance = distanceMeters / earthRadiusMeters;
  const bearing = toRadians(bearingDegrees);
  const originLatitude = toRadians(origin.latitude);
  const originLongitude = toRadians(origin.longitude);

  const nextLatitude = Math.asin(
    Math.sin(originLatitude) * Math.cos(angularDistance) +
      Math.cos(originLatitude) * Math.sin(angularDistance) * Math.cos(bearing),
  );

  const nextLongitude =
    originLongitude +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(originLatitude),
      Math.cos(angularDistance) -
        Math.sin(originLatitude) * Math.sin(nextLatitude),
    );

  return {
    latitude: (nextLatitude * 180) / Math.PI,
    longitude: (nextLongitude * 180) / Math.PI,
  };
}

export function buildCurvedRoutePoints(
  start: Coordinates,
  end: Coordinates,
  segments = 24,
) {
  const latitudeMidpoint = (start.latitude + end.latitude) / 2;
  const longitudeMidpoint = (start.longitude + end.longitude) / 2;
  const latitudeDelta = end.latitude - start.latitude;
  const longitudeDelta = end.longitude - start.longitude;
  const controlPoint = {
    latitude: latitudeMidpoint + longitudeDelta * 0.18,
    longitude: longitudeMidpoint - latitudeDelta * 0.18,
  };

  return Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    const inverse = 1 - t;

    return {
      latitude:
        inverse * inverse * start.latitude +
        2 * inverse * t * controlPoint.latitude +
        t * t * end.latitude,
      longitude:
        inverse * inverse * start.longitude +
        2 * inverse * t * controlPoint.longitude +
        t * t * end.longitude,
    };
  });
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}
