import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";

// The HIDE logo (emblem above the name) rising from dark grey to white on
// black, as the reference ends on its own wordmark.
export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  // A few frames of flicker as it switches on.
  const flicker = frame < 5 ? 0.35 + random(`flick-${frame}`) * 0.65 : 1;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "black",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 72,
          opacity: flicker,
          scale: interpolate(frame, [0, 56], [1.05, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          // invert() turns the black artwork white; brightness() fades it up.
          filter: `invert(1) brightness(${interpolate(frame, [0, 42], [0.16, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.33, 0, 0.2, 1),
          })})`,
        }}
      >
        <Img src={staticFile("brand/hide-emblem.svg")} style={{ height: 290 }} />
        <Img src={staticFile("brand/hide-wordmark.svg")} style={{ width: 800 }} />
      </div>
    </AbsoluteFill>
  );
};
