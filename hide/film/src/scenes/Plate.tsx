import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, CLAMP, EASE, SANS, SCRIPT, SERIF } from "../house";

export type PlateProps = {
  photo: string;
  numeral: string;
  kicker: string;
  name: string;
};

// A photograph hung on the purple wall, as in the lookbook of the site.
export const Plate: React.FC<PlateProps> = ({ photo, numeral, kicker, name }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.purple, alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 210,
          width: 900,
          height: 1125,
          overflow: "hidden",
          borderRadius: 6,
          clipPath: `inset(${interpolate(frame, [0, 26], [100, 0], { ...CLAMP, easing: EASE })}% 0% 0% 0%)`,
        }}
      >
        <Img
          src={staticFile(photo)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            scale: interpolate(frame, [0, durationInFrames], [1.0, 1.09], { ...CLAMP, output: "perceptual-scale" }),
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 1400,
          left: 90,
          right: 90,
          display: "flex",
          alignItems: "baseline",
          gap: 28,
          color: C.champagne,
          opacity: interpolate(frame, [14, 36], [0, 1], { ...CLAMP, easing: EASE }),
          translate: interpolate(frame, [14, 36], ["0px 22px", "0px 0px"], { ...CLAMP, easing: EASE }),
        }}
      >
        <span style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 46 }}>{numeral}</span>
        <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: "0.32em", textTransform: "uppercase", opacity: 0.74 }}>
          {kicker}
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1478,
          left: 84,
          right: 84,
          fontFamily: SCRIPT,
          fontSize: 148,
          lineHeight: 1.14,
          color: C.champagne,
          whiteSpace: "nowrap",
          clipPath: `inset(-20% ${interpolate(frame, [20, 52], [100, 0], { ...CLAMP, easing: EASE })}% -20% 0%)`,
        }}
      >
        {name}
      </div>
    </AbsoluteFill>
  );
};
