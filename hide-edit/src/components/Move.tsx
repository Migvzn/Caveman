import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  useCurrentFrame,
} from "remotion";

// Slow push-in plus hand-held shake, the camera move under every shot.
export const Move: React.FC<{
  dur: number;
  zoom?: [number, number];
  origin?: string;
  shake?: number;
  seed: string;
  children: React.ReactNode;
}> = ({ dur, zoom = [1.04, 1.12], origin = "50% 50%", shake = 4, seed, children }) => {
  const frame = useCurrentFrame();
  // Every other frame, like a cheap handheld rig at 15 fps.
  const step = Math.floor(frame / 2);
  const jitter = (axis: string) =>
    (random(`${seed}-${axis}-${step}`) - 0.5) * 2 * shake;

  return (
    <AbsoluteFill
      style={{
        transformOrigin: origin,
        scale: interpolate(frame, [0, dur], zoom, {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.2, 0.6, 0.35, 1),
        }),
        translate: `${jitter("x")}px ${jitter("y")}px`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
