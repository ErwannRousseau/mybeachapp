import { AppleMaps, GoogleMaps } from "expo-maps";
import { useCallback, useImperativeHandle, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import { useTheme, YStack } from "tamagui";
import type { NativeMapProps } from "@/src/features/map/native-map.types";
import { isNativeMapAvailable } from "@/src/features/map/native-map-availability";
import { Text } from "@/ui/typography";

const appleMapProperties: AppleMaps.MapProperties = {
  pointsOfInterest: {
    including: [
      AppleMaps.PointOfInterestCategory.BEACH,
      AppleMaps.PointOfInterestCategory.NATIONAL_PARK,
      AppleMaps.PointOfInterestCategory.PARK,
      AppleMaps.PointOfInterestCategory.PUBLIC_TRANSPORT,
    ],
  },
};

export function NativeMap({
  ref,
  markers,
  initialCameraPosition,
  onCameraMove,
  onMarkerPress,
  onMapPress,
  bottomInset,
  topInset,
}: NativeMapProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const appleMapRef = useRef<AppleMaps.MapView>(null);
  const googleMapRef = useRef<GoogleMaps.MapView>(null);
  const handleMarkerClick = useCallback(
    ({ id }: { id?: string }) => {
      if (id) onMarkerPress(id);
    },
    [onMarkerPress],
  );
  useImperativeHandle(
    ref,
    () => ({
      setCameraPosition(position) {
        const request =
          Platform.OS === "ios"
            ? appleMapRef.current?.setCameraPosition(position)
            : googleMapRef.current?.setCameraPosition(position);
        void request?.catch(() => undefined);
      },
    }),
    [],
  );

  if (!isNativeMapAvailable) {
    return (
      <YStack
        bg="$background"
        flex={1}
        gap="$sm"
        items="center"
        justify="center"
        p="$lg"
      >
        <Text text="center" weight="semibold">
          {t("activities.home.mapUnavailable")}
        </Text>
        <Text text="center" variant="muted">
          {t("activities.home.mapUnavailableHint")}
        </Text>
      </YStack>
    );
  }
  if (Platform.OS === "ios")
    return (
      <AppleMaps.View
        cameraPosition={initialCameraPosition}
        markers={markers.map(({ id, coordinates, title, monogram, tone }) => ({
          coordinates,
          id,
          monogram,
          tintColor: tone ? theme[tone].val : undefined,
          title,
        }))}
        onCameraMove={onCameraMove}
        onMapClick={onMapPress}
        onMarkerClick={handleMarkerClick}
        properties={appleMapProperties}
        ref={appleMapRef}
        style={{ flex: 1 }}
        uiSettings={{ compassEnabled: true, myLocationButtonEnabled: false }}
      />
    );
  return (
    <GoogleMaps.View
      cameraPosition={initialCameraPosition}
      contentPadding={{ bottom: bottomInset, top: topInset }}
      markers={markers.map(({ id, coordinates, title, monogram }) => ({
        coordinates,
        id,
        showCallout: false,
        snippet: monogram,
        title,
      }))}
      onCameraMove={onCameraMove}
      onMapClick={onMapPress}
      onMarkerClick={handleMarkerClick}
      ref={googleMapRef}
      style={{ flex: 1 }}
      uiSettings={{
        compassEnabled: true,
        myLocationButtonEnabled: false,
        zoomControlsEnabled: false,
      }}
    />
  );
}
