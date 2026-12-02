import type { ActivitySummary } from "@mybeachapp/shared/activities/types";
import { useQuery } from "convex/react";
import * as Location from "expo-location";
import type { CameraMoveEvent } from "expo-maps";
import { act, createElement, useImperativeHandle } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { NativeMapMarker } from "../../../src/features/map/native-map.types";
import {
  findByProp,
  findByText,
  findByType,
  queryByText,
  renderWithTamagui,
} from "../../../test/render-with-tamagui";
import HomeScreen from "../index";

const nativeMap = vi.hoisted(() => ({
  setCameraPosition: vi.fn(),
}));

vi.mock("expo-router", () => ({
  Stack: { Screen: () => null },
}));

vi.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ bottom: 34, left: 0, right: 0, top: 47 }),
}));

vi.mock("expo-location", () => ({
  Accuracy: { Balanced: 3 },
  getCurrentPositionAsync: vi.fn(),
  getForegroundPermissionsAsync: vi.fn(),
  PermissionStatus: {
    DENIED: "denied",
    GRANTED: "granted",
    UNDETERMINED: "undetermined",
  },
  requestForegroundPermissionsAsync: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useQuery: vi.fn(),
}));

vi.mock("@/src/features/map/native-map-availability", () => ({
  isNativeMapAvailable: true,
}));

vi.mock("@/src/features/map/native-map", () => ({
  NativeMap: function MockNativeMap({
    ref,
    ...props
  }: Record<string, unknown> & { ref?: React.Ref<unknown> }) {
    useImperativeHandle(ref, () => ({
      setCameraPosition: nativeMap.setCameraPosition,
    }));
    return createElement("NativeMap", props);
  },
}));

type NativeMapProps = {
  initialCameraPosition: {
    coordinates: { latitude: number; longitude: number };
    zoom: number;
  };
  markers: NativeMapMarker[];
  onCameraMove: (event: CameraMoveEvent) => void;
  onMarkerPress: (id: string) => void;
  onMapPress: () => void;
};

function nativeMapNode(root: Awaited<ReturnType<typeof renderWithTamagui>>) {
  return {
    props: findByType(root, "NativeMap").props as NativeMapProps,
  };
}

function locationPermission(
  status: Location.PermissionStatus,
): Location.LocationPermissionResponse {
  return {
    canAskAgain: status !== Location.PermissionStatus.DENIED,
    expires: "never",
    granted: status === Location.PermissionStatus.GRANTED,
    status,
  };
}

async function pressLocate(
  root: Awaited<ReturnType<typeof renderWithTamagui>>,
) {
  await act(async () => {
    findByProp(root, "onClick").props.onClick({
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    });
    await Promise.resolve();
    await Promise.resolve();
  });
}

const openActivity: ActivitySummary = {
  category: "ball_sport",
  currentParticipantsCount: 2,
  id: "activity-open",
  location: {
    addressLabel: "Plage de Bonne-Source",
    latitude: 47.266,
    longitude: -2.344,
    placeName: "Pornichet",
  },
  maxParticipants: 8,
  startDateTime: Date.now() + 3_600_000,
  status: "open",
  title: "Beach-volley",
};

const nearbyActivity: ActivitySummary = {
  ...openActivity,
  id: "activity-nearby",
  location: {
    ...openActivity.location,
    latitude: 47.2661,
    longitude: -2.3439,
  },
  title: "Pétanque",
};

beforeEach(() => {
  vi.mocked(useQuery).mockReset();
  vi.mocked(useQuery).mockImplementation((...args) =>
    args[1] === "skip" ? undefined : [openActivity],
  );
});

afterEach(() => {
  nativeMap.setCameraPosition.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("HomeScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("starts on the pilot zone without requesting device location", async () => {
    const root = await renderWithTamagui(<HomeScreen />);

    expect(nativeMapNode(root).props.initialCameraPosition).toEqual({
      coordinates: { latitude: 47.2591, longitude: -2.3242 },
      zoom: 11.5,
    });
    expect(findByProp(root, "placeholder").props.placeholder).toBe(
      "Ville, plage ou adresse",
    );
    expect(
      root.container.queryAll(
        (node) => node.props.accessibilityLabel === "Me localiser",
      ),
    ).not.toHaveLength(0);
    expect(Location.getForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  test("requests permission and recenters after a one-shot location succeeds", async () => {
    vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
      locationPermission(Location.PermissionStatus.UNDETERMINED),
    );
    vi.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue(
      locationPermission(Location.PermissionStatus.GRANTED),
    );
    vi.mocked(Location.getCurrentPositionAsync).mockResolvedValue({
      coords: {
        accuracy: 8,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        latitude: 47.2735,
        longitude: -2.2137,
        speed: null,
      },
      timestamp: 1,
    });
    const root = await renderWithTamagui(<HomeScreen />);

    await pressLocate(root);

    expect(Location.getForegroundPermissionsAsync).toHaveBeenCalledOnce();
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledOnce();
    expect(Location.getCurrentPositionAsync).toHaveBeenCalledOnce();
    expect(nativeMap.setCameraPosition).toHaveBeenCalledWith({
      coordinates: { latitude: 47.2735, longitude: -2.2137 },
      duration: 600,
      zoom: 14,
    });
    expect(nativeMapNode(root).props.markers).toContainEqual(
      expect.objectContaining({
        coordinates: { latitude: 47.2735, longitude: -2.2137 },
        id: "device-position",
      }),
    );
    expect(
      queryByText(root, "Position affichée sur la carte."),
    ).toBeUndefined();
  });

  test("keeps discovery usable when foreground permission is refused", async () => {
    vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
      locationPermission(Location.PermissionStatus.DENIED),
    );
    const root = await renderWithTamagui(<HomeScreen />);

    await pressLocate(root);

    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(Location.getCurrentPositionAsync).not.toHaveBeenCalled();
    expect(nativeMap.setCameraPosition).not.toHaveBeenCalled();
    expect(findByProp(root, "placeholder").props.placeholder).toBe(
      "Ville, plage ou adresse",
    );
    expect(
      queryByText(root, "Localisation refusée. Recherche un lieu."),
    ).toBeDefined();
  });

  test("keeps discovery usable when one-shot location fails", async () => {
    vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
      locationPermission(Location.PermissionStatus.GRANTED),
    );
    vi.mocked(Location.getCurrentPositionAsync).mockRejectedValue(
      new Error("Location unavailable"),
    );
    const root = await renderWithTamagui(<HomeScreen />);

    await pressLocate(root);

    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(nativeMap.setCameraPosition).not.toHaveBeenCalled();
    expect(findByProp(root, "placeholder").props.placeholder).toBe(
      "Ville, plage ou adresse",
    );
    expect(
      queryByText(root, "Position indisponible. Recherche un lieu."),
    ).toBeDefined();
  });

  test("stops locating when the one-shot device position times out", async () => {
    vi.useFakeTimers();
    vi.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(
      locationPermission(Location.PermissionStatus.GRANTED),
    );
    vi.mocked(Location.getCurrentPositionAsync).mockReturnValue(
      new Promise(() => undefined),
    );
    const root = await renderWithTamagui(<HomeScreen />);

    await pressLocate(root);
    expect(
      root.container.queryAll(
        (node) => node.props.accessibilityLabel === "Localisation…",
      ),
    ).not.toHaveLength(0);

    await act(async () => vi.advanceTimersByTimeAsync(10_000));

    expect(
      root.container.queryAll(
        (node) => node.props.accessibilityLabel === "Me localiser",
      ),
    ).not.toHaveLength(0);
    expect(
      queryByText(root, "Position indisponible. Recherche un lieu."),
    ).toBeDefined();
  });

  test("selects a search result and adds its provisional marker", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string | URL | Request) => {
        const url = new URL(String(input));
        const value =
          url.hostname === "geo.api.gouv.fr"
            ? [
                {
                  centre: { coordinates: [-2.3225, 47.2599], type: "Point" },
                  code: "44132",
                  departement: { code: "44", nom: "Loire-Atlantique" },
                  nom: "Pornichet",
                },
              ]
            : { features: [], type: "FeatureCollection" };

        return Promise.resolve({
          json: async () => value,
          ok: true,
          status: 200,
        } as Response);
      }),
    );
    const root = await renderWithTamagui(<HomeScreen />);
    const input = findByProp(root, "placeholder");

    await act(async () =>
      input.props.onChange({
        nativeEvent: { text: "Pornichet" },
        target: { value: "Pornichet" },
      }),
    );
    await act(async () => vi.advanceTimersByTimeAsync(300));
    const result = root.container.queryAll(
      (node) =>
        node.props.accessibilityLabel === "Choisir Pornichet, Loire-Atlantique",
    )[0];
    expect(result).toBeDefined();

    await act(async () =>
      (result.props.onPress ?? result.props.onClick)({
        stopPropagation: vi.fn(),
      }),
    );

    expect(nativeMap.setCameraPosition).toHaveBeenCalledWith({
      coordinates: { latitude: 47.2599, longitude: -2.3225 },
      duration: 600,
      zoom: 14,
    });
    expect(nativeMapNode(root).props.markers).toContainEqual(
      expect.objectContaining({
        coordinates: { latitude: 47.2599, longitude: -2.3225 },
        id: "provisional-place",
      }),
    );
  });

  test("queries only the latest settled native map viewport", async () => {
    vi.useFakeTimers();
    const root = await renderWithTamagui(<HomeScreen />);
    const map = nativeMapNode(root);

    expect(vi.mocked(useQuery).mock.calls.at(-1)?.[1]).toBe("skip");
    act(() => {
      map.props.onCameraMove({
        bearing: 0,
        coordinates: { latitude: 47.27, longitude: -2.38 },
        latitudeDelta: 0.3,
        longitudeDelta: 0.3,
        tilt: 0,
        zoom: 11,
      });
      map.props.onCameraMove({
        bearing: 0,
        coordinates: { latitude: 47.275, longitude: -2.38 },
        latitudeDelta: 0.13,
        longitudeDelta: 0.14,
        tilt: 0,
        zoom: 12,
      });
      vi.advanceTimersByTime(299);
    });
    expect(vi.mocked(useQuery).mock.calls.at(-1)?.[1]).toBe("skip");

    await act(async () => vi.advanceTimersByTimeAsync(1));

    const bounds = vi.mocked(useQuery).mock.calls.at(-1)?.[1];
    expect(bounds).toMatchObject({ south: 47.21 });
    expect(bounds).toMatchObject({ east: expect.closeTo(-2.31) });
    expect(bounds).toMatchObject({ north: expect.closeTo(47.34) });
    expect(bounds).toMatchObject({ west: expect.closeTo(-2.45) });
  });

  test("selects an activity marker and clears its preview on map press", async () => {
    vi.useFakeTimers();
    const root = await renderWithTamagui(<HomeScreen />);
    const map = nativeMapNode(root);

    await act(async () => {
      map.props.onCameraMove({
        bearing: 0,
        coordinates: { latitude: 47.25, longitude: -2.4 },
        latitudeDelta: 0.3,
        longitudeDelta: 0.4,
        tilt: 0,
        zoom: 14,
      });
      await vi.advanceTimersByTimeAsync(300);
    });

    const visibleMap = nativeMapNode(root);
    expect(visibleMap.props.markers).toContainEqual(
      expect.objectContaining({ id: "activity-open" }),
    );
    act(() => visibleMap.props.onMarkerPress("activity-open"));
    expect(findByText(root, "Beach-volley")).toBeTruthy();
    expect(findByText(root, "2 / 8")).toBeTruthy();

    act(() => visibleMap.props.onMapPress());
    expect(queryByText(root, "Beach-volley")).toBeUndefined();
  });

  test("expands a cluster when its marker is selected", async () => {
    vi.useFakeTimers();
    vi.mocked(useQuery).mockReturnValue([openActivity, nearbyActivity]);
    const root = await renderWithTamagui(<HomeScreen />);
    const map = nativeMapNode(root);

    await act(async () => {
      map.props.onCameraMove({
        bearing: 0,
        coordinates: { latitude: 47.25, longitude: -2.4 },
        latitudeDelta: 0.3,
        longitudeDelta: 0.4,
        tilt: 0,
        zoom: 11,
      });
      await vi.advanceTimersByTimeAsync(300);
    });

    const cluster = nativeMapNode(root).props.markers.find(({ id }) =>
      id.startsWith("cluster:"),
    );
    expect(cluster).toBeDefined();
    act(() => nativeMapNode(root).props.onMarkerPress(cluster?.id ?? ""));

    expect(nativeMap.setCameraPosition).toHaveBeenCalledWith(
      expect.objectContaining({
        coordinates: cluster?.coordinates,
        duration: 300,
        zoom: expect.any(Number),
      }),
    );
    expect(nativeMap.setCameraPosition.mock.calls[0]?.[0].zoom).toBeGreaterThan(
      11,
    );
  });
});
