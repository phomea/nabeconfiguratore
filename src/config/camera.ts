export type CameraTypes = "perspective" | "orthographic";

export const cameraConfig = {
  defaultType: "perspective",

  perspective: {
    position: [0.4, 0.2, 1],
    fov: 50,
  },
  orthographic: {
    near: 0.001,
    far: 100,
    zoom: 200,
    position: [0, 0, 3],
  },
} as const;
