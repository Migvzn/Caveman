import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, CLAMP, EASE, SANS, SCRIPT } from "../house";

// The signature: emblem, name, and the collection.
export const Signature: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.purple, alignItems: "center", justifyContent: "center", color: C.champagne }}>
      <Img
        src={staticFile("emblem-champagne.svg")}
        style={{
          width: 190,
          opacity: interpolate(frame, [8, 30], [0, 1], { ...CLAMP, easing: EASE }),
        }}
      />
      <div
        style={{
          marginTop: 64,
          paddingLeft: "0.42em",
          fontFamily: SANS,
          fontWeight: 500,
          fontSize: 112,
          letterSpacing: "0.42em",
          opacity: interpolate(frame, [16, 40], [0, 1], { ...CLAMP, easing: EASE }),
          translate: interpolate(frame, [16, 40], ["0px 16px", "0px 0px"], { ...CLAMP, easing: EASE }),
        }}
      >
        HIDE
      </div>
      <div
        style={{
          marginTop: 96,
          fontFamily: SCRIPT,
          fontSize: 104,
          lineHeight: 1.16,
          whiteSpace: "nowrap",
          clipPath: `inset(-20% ${interpolate(frame, [34, 68], [100, 0], { ...CLAMP, easing: EASE })}% -20% 0%)`,
        }}
      >
        The Signature Collection
      </div>
    </AbsoluteFill>
  );
};
