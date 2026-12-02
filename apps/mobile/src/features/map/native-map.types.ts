import type { CameraMoveEvent, CameraPosition } from "expo-maps";

export type NativeMapProps = {
  ref?: React.Ref<NativeMapRef>;
  markers: NativeMapMarker[];
  initialCameraPosition: CameraPosition;
  onCameraMove: (event: CameraMoveEvent) => void;
  onMarkerPress: (id: string) => void;
  onMapPress: () => void;
  bottomInset: number;
  topInset: number;
};

export type NativeMapMarker = {
  id: string;
  coordinates: { latitude: number; longitude: number };
  title?: string;
  monogram?: string;
  tone?: "accent" | "mutedForeground" | "success";
};

export type NativeMapRef = {
  setCameraPosition: (position: {
    coordinates: { latitude: number; longitude: number };
    zoom: number;
    duration?: number;
  }) => void;
};
