import { useCallback, useState } from "react";
import type { NativeMapRef } from "@/src/features/map/native-map.types";
import type { PlaceCandidate } from "@/src/features/map/place-search";

const PLACE_SELECTION_DURATION_MS = 600;
const PLACE_SELECTION_ZOOM = 14;

export function usePlaceSelection(
  cameraRef: React.RefObject<NativeMapRef | null>,
) {
  const [selectedPlace, setSelectedPlace] = useState<PlaceCandidate | null>(
    null,
  );
  const selectPlace = useCallback(
    (candidate: PlaceCandidate) => {
      setSelectedPlace(candidate);
      cameraRef.current?.setCameraPosition({
        coordinates: {
          latitude: candidate.coordinates[1],
          longitude: candidate.coordinates[0],
        },
        duration: PLACE_SELECTION_DURATION_MS,
        zoom: PLACE_SELECTION_ZOOM,
      });
    },
    [cameraRef],
  );

  return { selectedPlace, selectPlace };
}
