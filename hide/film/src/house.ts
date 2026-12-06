import { loadFont } from "@remotion/fonts";
import { Easing, staticFile } from "remotion";

// The colours and typefaces of the house, as on the site.
export const C = {
  purple: "#35101F",
  bordeaux: "#501C32",
  champagne: "#E9DFCE",
  ivory: "#F7F3EC",
  ink: "#292321",
};

export const SCRIPT = "Carattere";
export const SERIF = "Cormorant Garamond";
export const SANS = "Manrope";

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

await Promise.all([
  loadFont({ family: SCRIPT, url: staticFile("carattere-400-latin.woff2"), weight: "400" }),
  loadFont({ family: SERIF, url: staticFile("cormorant-500-normal.woff2"), weight: "500" }),
  loadFont({ family: SERIF, url: staticFile("cormorant-400-italic.woff2"), weight: "400", style: "italic" }),
  loadFont({ family: SANS, url: staticFile("manrope-500.woff2"), weight: "500" }),
  loadFont({ family: SANS, url: staticFile("manrope-600.woff2"), weight: "600" }),
]);
