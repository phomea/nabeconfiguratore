import { DPR } from "../config/config";
import type { DeviceSnapshot } from "./useDevice";
import { useMemo } from "react";

export type PerformanceProfile = {
  tier: "desktop" | "mobile";
  canvas: {
    maxDpr: number;
    noLightingMaxDpr: number;
    interactionDpr: number;
    recoveryStartDpr: number;
    antialias: boolean;
    shadowType: "soft" | "basic";
  };
  shadows: {
    mapSize: number;
    radius: number;
    normalBias: number;
  };
  ao: {
    enabled: boolean;
    intensity: number;
    radius: number;
    distanceFalloff: number;
    quality: "performance" | "low" | "medium" | "high" | "ultra";
    aoSamples: number;
    denoiseSamples: number;
    denoiseRadius: number;
    resolutionScale: number;
    halfRes: boolean;
    depthAwareUpsampling: boolean;
  };
};

export default function usePerformanceProfile(
  device: DeviceSnapshot,
): PerformanceProfile {
  return useMemo(() => {
    // Performance tier must not downgrade desktop windows that are simply narrow.
    const isMobileTier =
      device.isCoarsePointer && (device.isMobile || device.isTablet);
    const isLowEndDevice =
      (typeof device.deviceMemory === "number" && device.deviceMemory <= 4) ||
      (typeof device.hardwareConcurrency === "number" &&
        device.hardwareConcurrency <= 4);

    if (isMobileTier) {
      return {
        tier: "mobile" as const,
        canvas: {
          maxDpr: Math.min(DPR.mobileMax, 1.4),
          noLightingMaxDpr: Math.min(DPR.noLighting, 1.2),
          interactionDpr: Math.min(DPR.interaction, 0.5),
          recoveryStartDpr: 0.95,
          antialias: false,
          shadowType: "basic" as const,
        },
        shadows: {
          mapSize: 1024,
          radius: 3,
          normalBias: 0.02,
        },
        ao: {
          enabled: true,
          intensity: 0.22,
          radius: 0.28,
          distanceFalloff: 1.9,
          quality: "performance" as const,
          aoSamples: 2,
          denoiseSamples: 1,
          denoiseRadius: 1,
          resolutionScale: 0.45,
          halfRes: true,
          depthAwareUpsampling: false,
        },
      };
    }

    const desktopDprCap = isLowEndDevice ? Math.min(DPR.max, 1.6) : DPR.max;
    const noLightingDprCap = isLowEndDevice
      ? Math.min(DPR.noLighting, 1.5)
      : DPR.noLighting;

    return {
      tier: "desktop" as const,
      canvas: {
        maxDpr: desktopDprCap,
        noLightingMaxDpr: noLightingDprCap,
        interactionDpr: DPR.interaction,
        recoveryStartDpr: 1,
        antialias: true,
        shadowType: "basic" as const,
      },
      shadows: {
        mapSize: isLowEndDevice ? 1536 : 2048,
        radius: 5,
        normalBias: 0.03,
      },
      ao: {
        enabled: true,
        intensity: 0.35,
        radius: 0.34,
        distanceFalloff: 2.2,
        quality: "performance" as const,
        aoSamples: isLowEndDevice ? 4 : 6,
        denoiseSamples: 1,
        denoiseRadius: 1,
        resolutionScale: isLowEndDevice ? 0.55 : 0.65,
        halfRes: true,
        depthAwareUpsampling: true,
      },
    };
  }, [
    device.deviceMemory,
    device.hardwareConcurrency,
    device.isCoarsePointer,
    device.isMobile,
    device.isTablet,
  ]);
}
