import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// HIDE Grotesk, the brand's own typeface (see public/brand/HIDE-GROTESK-LICENSE.txt).
export const FONT = "HIDE Grotesk";

loadFont({
  family: FONT,
  url: staticFile("brand/hide-grotesk-700.woff2"),
  weight: "700",
});

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// The red card of the reference edit. HIDE burgundy would be "#451522".
export const ACCENT = "#D3141B";

// Black and white treatments, as CSS filters.
export const LOOKS = {
  // Footage: shadows lifted with a gamma curve first (the source film is
  // dark), then contrast, so blacks stay deep without crushing the scene.
  bw: "grayscale(1) url(#gamma-85) contrast(1.4) brightness(1.1)",
  lift: "grayscale(1) url(#gamma-60) contrast(1.4) brightness(1.12)",
  night: "grayscale(1) url(#gamma-42) contrast(1.35) brightness(1.15)",
  // Panther photographs.
  dark: "grayscale(1) url(#gamma-60) contrast(1.6) brightness(1.05)",
  highKey: "grayscale(1) brightness(2.2) contrast(1.8)",
  blown: "grayscale(1) brightness(3.4) contrast(1.4)",
  inverted: "grayscale(1) url(#gamma-42) contrast(1.8) invert(1)",
  threshold: "grayscale(1) brightness(1.2) contrast(16)",
  ink: "grayscale(1) blur(16px) brightness(1.8) contrast(18)",
  burst: "grayscale(1) brightness(2.4) contrast(1.6)",
  // Colour fringes of the zoom burst, screened over the grey frame.
  burstRed: "grayscale(1) brightness(2.2) contrast(1.6) sepia(1) saturate(6) hue-rotate(-40deg)",
  burstCyan: "grayscale(1) brightness(2.2) contrast(1.6) sepia(1) saturate(6) hue-rotate(150deg)",
} as const;

export type Look = keyof typeof LOOKS;
