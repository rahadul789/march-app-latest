import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

import {
  buildCurvedRoutePoints,
  calculateDistanceMeters,
  getTrackingBaseProgress,
  getTrackingCameraBand,
  getTrackingViewportRegion,
  offsetCoordinateByDistance,
  TRACKING_ARRIVED_DISTANCE_METERS,
  TRACKING_NEARBY_DISTANCE_METERS,
} from "@/src/lib/order-tracking";
import { colors, radius, shadows, spacing, typography } from "@/src/theme";
import type { Coordinates, OrderStatus } from "@/src/types/models";

type LiveOrderMapProps = {
  customerLocation: Coordinates;
  restaurantLocation: Coordinates;
  status: OrderStatus;
  riderAccentColor: string;
  riderName: string;
  riderVehicleIcon?: "bicycle-outline" | "rocket-outline";
};

const HomeMarkerContent = memo(function HomeMarkerContent() {
  return (
    <View collapsable={false} style={styles.markerRoot}>
      <View style={styles.customerMarkerPin}>
        <Ionicons name="home" size={13} color={colors.surface} />
      </View>
    </View>
  );
});

const RiderMarkerContent = memo(function RiderMarkerContent({
  riderAccentColor,
  riderName: _riderName,
  riderVehicleIcon,
}: {
  riderAccentColor: string;
  riderName: string;
  riderVehicleIcon: "bicycle-outline" | "rocket-outline";
}) {
  return (
    <View collapsable={false} style={styles.markerRoot}>
      <View
        style={[
          styles.riderMarkerPin,
          {
            backgroundColor: riderAccentColor,
          },
        ]}
      >
        <Ionicons name={riderVehicleIcon} size={13} color={colors.surface} />
      </View>
    </View>
  );
});

export const LiveOrderMap = memo(function LiveOrderMap({
  customerLocation,
  restaurantLocation: _restaurantLocation,
  status,
  riderAccentColor,
  riderName,
  riderVehicleIcon = "bicycle-outline",
}: LiveOrderMapProps) {
  const mapRef = useRef<MapView | null>(null);
  const mapReadyRef = useRef(false);
  const lastCameraBandRef = useRef<ReturnType<typeof getTrackingCameraBand> | null>(
    null,
  );
  const lastProximityStateRef = useRef<"default" | "nearby" | "arriving">("default");

  const [travelProgress, setTravelProgress] = useState(() =>
    getTrackingBaseProgress(status),
  );
  const [shouldTrackMarkerViews, setShouldTrackMarkerViews] = useState(true);

  useEffect(() => {
    setTravelProgress((current) =>
      Math.max(current, getTrackingBaseProgress(status)),
    );
  }, [status]);

  useEffect(() => {
    if (status === "delivered") {
      setTravelProgress(1);
      return;
    }

    if (status !== "picked_up") {
      return;
    }

    const progressInterval = setInterval(() => {
      setTravelProgress((current) => Math.min(current + 0.085, 0.985));
    }, 1100);

    return () => {
      clearInterval(progressInterval);
    };
  }, [status]);

  useEffect(() => {
    const markerTrackingTimer = setTimeout(() => {
      setShouldTrackMarkerViews(false);
    }, 700);

    return () => {
      clearTimeout(markerTrackingTimer);
    };
  }, []);

  const mockRiderStartLocation = useMemo(
    () => offsetCoordinateByDistance(customerLocation, 1000, 128),
    [customerLocation],
  );

  const routeAnchorLocation = useMemo(
    () =>
      status === "delivered"
        ? customerLocation
        : mockRiderStartLocation,
    [customerLocation, mockRiderStartLocation, status],
  );

  const dottedRoute = useMemo(
    () => buildCurvedRoutePoints(routeAnchorLocation, customerLocation, 28),
    [customerLocation, routeAnchorLocation],
  );

  const riderRouteIndex = useMemo(() => {
    if (status === "delivered") {
      return dottedRoute.length - 1;
    }

    return Math.min(
      dottedRoute.length - 1,
      Math.max(0, Math.round(travelProgress * (dottedRoute.length - 1))),
    );
  }, [dottedRoute.length, status, travelProgress]);

  const riderLocation = useMemo(() => {
    if (status === "delivered") {
      return customerLocation;
    }

    return dottedRoute[riderRouteIndex];
  }, [customerLocation, dottedRoute, riderRouteIndex, status]);

  const remainingRoute = useMemo(() => {
    const nextRoute = dottedRoute.slice(riderRouteIndex);

    if (nextRoute.length >= 2) {
      return nextRoute;
    }

    return [riderLocation, customerLocation];
  }, [customerLocation, dottedRoute, riderLocation, riderRouteIndex]);

  const distanceMeters = useMemo(
    () => calculateDistanceMeters(riderLocation, customerLocation),
    [customerLocation, riderLocation],
  );
  const cameraBand = useMemo(
    () => getTrackingCameraBand(distanceMeters),
    [distanceMeters],
  );
  const viewportRegion = useMemo(
    () => getTrackingViewportRegion(riderLocation, customerLocation, distanceMeters),
    [customerLocation, distanceMeters, riderLocation],
  );
  const initialViewportRegion = useMemo(
    () =>
      getTrackingViewportRegion(
        mockRiderStartLocation,
        customerLocation,
        calculateDistanceMeters(mockRiderStartLocation, customerLocation),
      ),
    [customerLocation, mockRiderStartLocation],
  );

  const isNearby =
    status === "picked_up" &&
    distanceMeters <= TRACKING_NEARBY_DISTANCE_METERS &&
    distanceMeters > TRACKING_ARRIVED_DISTANCE_METERS;
  const isArriving =
    status === "picked_up" &&
    distanceMeters <= TRACKING_ARRIVED_DISTANCE_METERS;
  const statusChipCopy = useMemo(() => {
    if (status === "delivered") {
      return {
        label: "Delivered",
        detail: "Order reached your address",
      };
    }

    if (isArriving) {
      return {
        label: "Arriving now",
        detail: "Rider is almost at your doorstep",
      };
    }

    if (isNearby) {
      return {
        label: "Nearby",
        detail: "Rider is very close to your location",
      };
    }

    if (status === "picked_up") {
      return {
        label: "On the way",
        detail: `${Math.max(1, Math.round(distanceMeters / 100)) / 10} km away`,
      };
    }

    if (status === "preparing") {
      return {
        label: "Preparing",
        detail: "Rider will move after pickup",
      };
    }

    return {
      label: "Getting ready",
      detail: "Waiting for restaurant handoff",
    };
  }, [distanceMeters, isArriving, isNearby, status]);

  useEffect(() => {
    if (!mapReadyRef.current || status !== "picked_up") {
      return;
    }

    if (lastCameraBandRef.current === cameraBand) {
      return;
    }

    lastCameraBandRef.current = cameraBand;
    mapRef.current?.animateToRegion(viewportRegion, 850);
  }, [cameraBand, status, viewportRegion]);

  useEffect(() => {
    const nextState = isArriving ? "arriving" : isNearby ? "nearby" : "default";

    if (lastProximityStateRef.current === nextState) {
      return;
    }

    if (nextState === "nearby") {
      void Haptics.selectionAsync().catch(() => undefined);
    }

    if (nextState === "arriving") {
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
    }

    lastProximityStateRef.current = nextState;
  }, [isArriving, isNearby]);

  return (
    <View style={styles.card}>
      <View style={styles.mapWrap}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={initialViewportRegion}
          showsCompass={false}
          toolbarEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          scrollEnabled={false}
          zoomEnabled={false}
          minZoomLevel={13}
          maxZoomLevel={19}
          onMapReady={() => {
            mapReadyRef.current = true;
            lastCameraBandRef.current = cameraBand;
            mapRef.current?.animateToRegion(viewportRegion, 1);
          }}
        >
          <Polyline
            coordinates={remainingRoute}
            strokeColor="rgba(255,255,255,0.92)"
            strokeWidth={5}
          />
          <Polyline
            coordinates={remainingRoute}
            strokeColor={colors.rose}
            strokeWidth={3}
            lineDashPattern={[2, 9]}
          />

          <Marker
            coordinate={customerLocation}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={3}
            tracksViewChanges={shouldTrackMarkerViews}
          >
            <HomeMarkerContent />
          </Marker>

          <Marker
            coordinate={riderLocation}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={4}
            tracksViewChanges={shouldTrackMarkerViews}
          >
            <RiderMarkerContent
              riderAccentColor={riderAccentColor}
              riderName={riderName}
              riderVehicleIcon={riderVehicleIcon}
            />
          </Marker>
        </MapView>
      </View>

      <View style={styles.statusFooter}>
        <View style={styles.statusFooterTopRow}>
          <View style={styles.mapModeBadge}>
            <Ionicons name="radio-outline" size={14} color={colors.coral} />
            <Text style={styles.mapModeText}>Live location</Text>
          </View>

          {isArriving ? (
            <View style={styles.arrivedBadge}>
              <Ionicons name="flash" size={14} color={colors.coral} />
              <Text style={styles.arrivedText}>Rider is at your spot</Text>
            </View>
          ) : isNearby ? (
            <View style={styles.nearbyBadge}>
              <Ionicons name="flash" size={14} color={colors.success} />
              <Text style={styles.nearbyText}>Rider is nearby</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.statusChip}>
          <View
            style={[
              styles.statusChipIconWrap,
              isArriving && styles.statusChipIconWrapArriving,
              isNearby && styles.statusChipIconWrapNearby,
            ]}
          >
            <Ionicons
              name={status === "delivered" ? "checkmark-done" : "time-outline"}
              size={15}
              color={isArriving ? colors.coral : isNearby ? colors.success : colors.ink}
            />
          </View>
          <View style={styles.statusChipCopy}>
            <Text
              style={[
                styles.statusChipLabel,
                isArriving && styles.statusChipLabelArriving,
                isNearby && styles.statusChipLabelNearby,
              ]}
            >
              {statusChipCopy.label}
            </Text>
            <Text style={styles.statusChipDetail}>{statusChipCopy.detail}</Text>
          </View>
        </View>
      </View>
    </View>
  );
});

  const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xxl,
    backgroundColor: colors.surface,
    overflow: "hidden",
    ...shadows.soft,
  },
  mapWrap: {
    height: 228,
    overflow: "hidden",
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
  },
  map: {
    flex: 1,
  },
  statusFooter: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  statusFooterTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  mapModeBadge: {
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  mapModeText: {
    ...typography.small,
    color: colors.ink,
  },
  nearbyBadge: {
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: "#EAF7EE",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(20,152,91,0.12)",
  },
  nearbyText: {
    ...typography.small,
    color: colors.success,
  },
  arrivedBadge: {
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,241,233,0.96)",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(255,122,89,0.14)",
  },
  arrivedText: {
    ...typography.small,
    color: colors.coral,
  },
  statusChip: {
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  statusChipIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
  },
  statusChipIconWrapNearby: {
    backgroundColor: "#EAF7EE",
  },
  statusChipIconWrapArriving: {
    backgroundColor: "#FFF1E9",
  },
  statusChipCopy: {
    flex: 1,
    gap: 2,
  },
  statusChipLabel: {
    ...typography.small,
    color: colors.ink,
  },
  statusChipLabelNearby: {
    color: colors.success,
  },
  statusChipLabelArriving: {
    color: colors.coral,
  },
  statusChipDetail: {
    ...typography.caption,
    color: colors.muted,
  },
  markerRoot: {
    alignItems: "center",
    justifyContent: "center",
    width: 28,
    height: 28,
  },
  customerMarkerPin: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.rose,
    borderWidth: 2,
    borderColor: colors.surface,
    ...shadows.soft,
  },
  riderMarkerPin: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
    borderWidth: 2,
    borderColor: colors.surface,
    ...shadows.soft,
  },
});
