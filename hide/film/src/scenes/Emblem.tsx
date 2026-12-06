import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CLAMP, EASE, SANS } from "../house";

// The emblem alone, on imperial purple.
export const Emblem: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.purple, alignItems: "center", justifyContent: "center" }}>
      <Img
        src={staticFile("emblem-champagne.svg")}
        style={{
          width: 300,
          opacity: interpolate(frame, [6, 34], [0, 1], { ...CLAMP, easing: EASE }),
          scale: interpolate(frame, [6, 60], [0.9, 1], { ...CLAMP, easing: EASE, output: "perceptual-scale" }),
        }}
      />
      <div
        style={{
          marginTop: 96,
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: 34,
          letterSpacing: "0.34em",
          textTransform: "uppercase",
          color: C.champagne,
          opacity: interpolate(frame, [30, 54], [0, 0.72], { ...CLAMP, easing: EASE }),
          translate: interpolate(frame, [30, 54], ["0px 18px", "0px 0px"], { ...CLAMP, easing: EASE }),
        }}
      >
        Maison de Jiu-Jitsu
      </div>
    </AbsoluteFill>
  );
};
