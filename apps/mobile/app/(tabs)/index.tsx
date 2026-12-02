import { api } from "@mybeachapp/backend/convex/_generated/api";
import type { ViewportBounds } from "@mybeachapp/shared/activities/types";
import { LocateFixed } from "@tamagui/lucide-icons-2";
import { useQuery } from "convex/react";
import type { CameraMoveEvent } from "expo-maps";
import { Stack } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { XStack, YStack } from "tamagui";
import { formatActivityStartTime } from "@/src/features/activities/activity-presentation";
import { ActivityCard } from "@/src/features/activities/components/activity-card";
import { useActivityMap } from "@/src/features/activities/use-activity-map";
import { PlaceSearchOverlay } from "@/src/features/map/components/place-search-overlay";
import { NativeMap } from "@/src/features/map/native-map";
import type { NativeMapRef } from "@/src/features/map/native-map.types";
import { isNativeMapAvailable } from "@/src/features/map/native-map-availability";
import { useForegroundLocation } from "@/src/features/map/use-foreground-location";
import { usePlaceSelection } from "@/src/features/map/use-place-selection";
import { useLocale } from "@/src/localization/use-locale";
import {
  getMapTabBarBottomOffset,
  TAB_BAR_HEIGHT,
} from "@/src/navigation/layout/tab-bar-metrics";
import { Button } from "@/ui/button";
import { FloatingSurface } from "@/ui/surface";
import { Text } from "@/ui/typography";

const PILOT_ZONE = { latitude: 47.2591, longitude: -2.3242 };
const INITIAL_CAMERA_POSITION = { coordinates: PILOT_ZONE, zoom: 11.5 };
const VIEWPORT_DEBOUNCE_MS = 300;
const MAX_VIEWPORT_SPAN = 5;

export default function HomeScreen() {
  const mapRef = useRef<NativeMapRef>(null);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { currentLocale } = useLocale();
  const { devicePosition, isLocating, locateDevice, locationFeedback } =
    useForegroundLocation();
  const { selectedPlace, selectPlace } = usePlaceSelection(mapRef);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string>();
  const [viewport, setViewport] = useState<ViewportBounds>();
  const [zoom, setZoom] = useState(11.5);
  const activities = useQuery(
    api.activities.listOpenByViewport,
    viewport ?? "skip",
  );
  const { markers, getClusterExpansionZoom } = useActivityMap(
    activities,
    viewport,
    zoom,
    selectedActivityId,
  );
  const selectedActivity = activities?.find(
    ({ id }) => id === selectedActivityId,
  );
  const ornamentBottom =
    getMapTabBarBottomOffset(insets.bottom) + TAB_BAR_HEIGHT + 12;

  useEffect(() => {
    if (devicePosition) {
      mapRef.current?.setCameraPosition({
        coordinates: {
          latitude: devicePosition[1],
          longitude: devicePosition[0],
        },
        duration: 600,
        zoom: 14,
      });
    }
  }, [devicePosition]);
  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const handleMapPress = useCallback(
    () => setSelectedActivityId(undefined),
    [],
  );

  function handleCameraMove(event: CameraMoveEvent) {
    const { latitude, longitude } = event.coordinates;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180 ||
      !Number.isFinite(event.zoom) ||
      !Number.isFinite(event.latitudeDelta) ||
      !Number.isFinite(event.longitudeDelta) ||
      event.latitudeDelta <= 0 ||
      event.longitudeDelta <= 0 ||
      event.latitudeDelta > MAX_VIEWPORT_SPAN ||
      event.longitudeDelta > MAX_VIEWPORT_SPAN
    ) {
      setViewport(undefined);
      return;
    }
    const south = Math.max(-90, latitude - event.latitudeDelta / 2);
    const north = Math.min(90, latitude + event.latitudeDelta / 2);
    const normalizeLongitude = (value: number) =>
      ((((value + 180) % 360) + 360) % 360) - 180;
    const west = normalizeLongitude(longitude - event.longitudeDelta / 2);
    const east = normalizeLongitude(longitude + event.longitudeDelta / 2);
    debounceRef.current = setTimeout(() => {
      setZoom(event.zoom);
      setViewport({ east, north, south, west });
    }, VIEWPORT_DEBOUNCE_MS);
  }

  function handleMarkerPress(id: string) {
    if (!id.startsWith("cluster:")) {
      if (id !== "device-position" && id !== "provisional-place")
        setSelectedActivityId(id);
      return;
    }
    const marker = markers.find((item) => item.id === id);
    if (!marker) return;
    mapRef.current?.setCameraPosition({
      coordinates: marker.coordinates,
      duration: 300,
      zoom: getClusterExpansionZoom(Number(id.slice("cluster:".length))),
    });
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <YStack bg="$background" flex={1}>
        <NativeMap
          bottomInset={ornamentBottom}
          initialCameraPosition={INITIAL_CAMERA_POSITION}
          markers={[
            ...markers,
            ...(devicePosition
              ? [
                  {
                    coordinates: {
                      latitude: devicePosition[1],
                      longitude: devicePosition[0],
                    },
                    id: "device-position",
                    title: t("activities.home.devicePosition"),
                    tone: "mutedForeground" as const,
                  },
                ]
              : []),
            ...(selectedPlace
              ? [
                  {
                    coordinates: {
                      latitude: selectedPlace.coordinates[1],
                      longitude: selectedPlace.coordinates[0],
                    },
                    id: "provisional-place",
                    title: t("activities.home.placeSearch.provisionalPin"),
                    tone: "accent" as const,
                  },
                ]
              : []),
          ]}
          onCameraMove={handleCameraMove}
          onMapPress={handleMapPress}
          onMarkerPress={handleMarkerPress}
          ref={mapRef}
          topInset={insets.top + 72}
        />
        {isNativeMapAvailable ? (
          <>
            <YStack
              l="$md"
              position="absolute"
              r="$md"
              t={insets.top + 12}
              z={10}
            >
              <PlaceSearchOverlay onSelect={selectPlace} />
            </YStack>
            <YStack
              b={ornamentBottom}
              gap="$md"
              l="$md"
              mb="$3.5"
              pointerEvents="box-none"
              position="absolute"
              r="$md"
              z={10}
            >
              <XStack
                gap="$xs"
                items="center"
                pointerEvents="box-none"
                self="flex-end"
              >
                {locationFeedback ? (
                  <FloatingSurface maxW={220} p="$sm">
                    <Text
                      accessibilityLiveRegion="polite"
                      accessibilityRole="alert"
                      size="md"
                    >
                      {locationFeedback}
                    </Text>
                  </FloatingSurface>
                ) : null}
                <Button
                  accessibilityLabel={t(
                    isLocating
                      ? "activities.home.locating"
                      : "activities.home.locate",
                  )}
                  accessibilityState={{ busy: isLocating }}
                  icon={LocateFixed}
                  loading={isLocating}
                  onPress={locateDevice}
                  size="icon"
                  variant="surface"
                />
              </XStack>
              {selectedActivity ? (
                <ActivityCard
                  category={selectedActivity.category}
                  distance={
                    selectedActivity.location.placeName ??
                    selectedActivity.location.addressLabel
                  }
                  participants={`${selectedActivity.currentParticipantsCount} / ${selectedActivity.maxParticipants}`}
                  status={selectedActivity.status}
                  time={formatActivityStartTime(
                    selectedActivity.startDateTime,
                    currentLocale,
                  )}
                  title={selectedActivity.title}
                />
              ) : null}
            </YStack>
          </>
        ) : null}
      </YStack>
    </>
  );
}
