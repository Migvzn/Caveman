import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { ACCENT, FONT, HEIGHT, WIDTH } from "../theme";

type Variant = "red" | "glitchDark" | "glitchLight";

const IMAGE_LOOK: Record<Variant, string> = {
  red: "grayscale(1) brightness(1.9) contrast(1.45)",
  glitchDark: "grayscale(1) brightness(1.15) contrast(5)",
  glitchLight: "grayscale(1) brightness(2.9) contrast(5) url(#rgb-split)",
};

// The word repeated across the frame, cut out of a flat card, with the
// panther showing through the letters. Same idea as the reference's red card.
export const TitleCard: React.FC<{
  word: string;
  variant: Variant;
  dur: number;
  startX: number;
  endX: number;
  image: string;
}> = ({ word, variant, dur, startX, endX, image }) => {
  const frame = useCurrentFrame();
  const id = `letters-${variant}`;
  const x = interpolate(frame, [0, dur], [startX, endX], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glitch = variant !== "red";
  const slip = glitch ? (random(`slip-${variant}-${frame}`) - 0.5) * 40 : 0;

  const card =
    variant === "red"
      ? ACCENT
      : variant === "glitchDark"
        ? "#777777"
        : "#CDCDCD";

  // Tall heavy letters: HIDE Grotesk Bold, thickened with a stroke and
  // stretched 1.3x in height, close to the reference's block capitals.
  const cy = HEIGHT / 2;
  const text = (
    <text
      x={x + slip}
      y={cy + 158}
      transform={`translate(0 ${cy}) scale(1 1.3) translate(0 ${-cy})`}
      fontFamily={FONT}
      fontWeight={700}
      fontSize={420}
      letterSpacing={-10}
      strokeWidth={16}
      strokeLinejoin="round"
    >
      {word.repeat(4)}
    </text>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "black", overflow: "hidden" }}>
      {/* What shows through the letters */}
      <AbsoluteFill
        style={{
          scale: interpolate(frame, [0, dur], [1.08, 1.16]),
        }}
      >
        <Img
          src={staticFile(image)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "50% 42%",
            filter: IMAGE_LOOK[variant],
          }}
        />
        {variant === "glitchDark" ? (
          // Bloom: the bright spots burn and glow, like the reference.
          <Img
            src={staticFile(image)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 42%",
              filter: "grayscale(1) brightness(1.4) contrast(6) blur(22px)",
              mixBlendMode: "screen",
            }}
          />
        ) : null}
      </AbsoluteFill>

      {/* The card, with the letters cut out */}
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={WIDTH} height={HEIGHT}>
            <rect width={WIDTH} height={HEIGHT} fill="white" />
            <g fill="black" stroke="black">
              {text}
            </g>
          </mask>
          <pattern id={`${id}-stripes`} width={4} height={8} patternUnits="userSpaceOnUse">
            <rect width={4} height={8} fill={card} />
            <rect x={3} width={1} height={8} fill={variant === "glitchDark" ? "#5E5E5E" : "#B4B4B4"} />
          </pattern>
        </defs>
        <rect
          width={WIDTH}
          height={HEIGHT}
          fill={glitch ? `url(#${id}-stripes)` : card}
          mask={`url(#${id})`}
        />
      </svg>
    </AbsoluteFill>
  );
};
