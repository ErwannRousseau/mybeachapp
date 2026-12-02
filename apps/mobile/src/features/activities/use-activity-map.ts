import type {
  ActivitySummary,
  ViewportBounds,
} from "@mybeachapp/shared/activities/types";
import { useMemo } from "react";
import Supercluster from "supercluster";
import type { NativeMapMarker } from "@/src/features/map/native-map.types";

type ActivityPoint = { activityId: string; title: string };
const EMPTY_ACTIVITIES: ActivitySummary[] = [];

export function useActivityMap(
  activities: ActivitySummary[] | undefined,
  viewport: ViewportBounds | undefined,
  zoom: number,
  selectedId?: string,
) {
  const index = useMemo(() => {
    const cluster = new Supercluster<ActivityPoint>({
      maxZoom: 16,
      radius: 50,
    });
    cluster.load(
      (activities ?? EMPTY_ACTIVITIES)
        .filter((activity) => activity.status === "open")
        .map(
          (activity): GeoJSON.Feature<GeoJSON.Point, ActivityPoint> => ({
            geometry: {
              coordinates: [
                activity.location.longitude,
                activity.location.latitude,
              ],
              type: "Point",
            },
            properties: { activityId: activity.id, title: activity.title },
            type: "Feature",
          }),
        ),
    );
    return cluster;
  }, [activities]);

  const markers = useMemo<NativeMapMarker[]>(() => {
    if (!viewport) return [];
    return index
      .getClusters(
        [viewport.west, viewport.south, viewport.east, viewport.north],
        Math.floor(zoom),
      )
      .map((feature) => {
        const [longitude, latitude] = feature.geometry.coordinates;
        if ("cluster_id" in feature.properties) {
          return {
            coordinates: { latitude, longitude },
            id: `cluster:${feature.properties.cluster_id}`,
            monogram: String(feature.properties.point_count_abbreviated),
            tone: "accent",
          };
        }
        const { activityId, title } = feature.properties;
        return {
          coordinates: { latitude, longitude },
          id: activityId,
          monogram: title.slice(0, 1).toUpperCase(),
          title,
          tone: selectedId === activityId ? "accent" : "success",
        };
      });
  }, [index, selectedId, viewport, zoom]);

  function getClusterExpansionZoom(id: number) {
    return index.getClusterExpansionZoom(id);
  }
  return { getClusterExpansionZoom, markers };
}
