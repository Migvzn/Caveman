import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, CLAMP, EASE, SCRIPT, SERIF } from "../house";

// The line of the house, written on like the headings of the site.
export const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const line: React.CSSProperties = {
    fontFamily: SCRIPT,
    fontSize: 218,
    lineHeight: 1.12,
    color: C.ink,
    whiteSpace: "nowrap",
    padding: "0 40px",
  };
  return (
    <AbsoluteFill style={{ backgroundColor: C.ivory, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          ...line,
          clipPath: `inset(-20% ${interpolate(frame, [8, 46], [100, 0], { ...CLAMP, easing: EASE })}% -20% 0%)`,
        }}
      >
        The art of
      </div>
      <div
        style={{
          ...line,
          clipPath: `inset(-20% ${interpolate(frame, [22, 62], [100, 0], { ...CLAMP, easing: EASE })}% -20% 0%)`,
        }}
      >
        Jiu-Jitsu.
      </div>
      <div
        style={{
          marginTop: 84,
          fontFamily: SERIF,
          fontStyle: "italic",
          fontWeight: 400,
          fontSize: 62,
          color: C.ink,
          opacity: interpolate(frame, [52, 72], [0, 0.78], { ...CLAMP, easing: EASE }),
        }}
      >
        Precision in every detail.
      </div>
    </AbsoluteFill>
  );
};
