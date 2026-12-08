import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, staticFile } from "remotion";
import { FPS, LOOKS, Look } from "../theme";
import { Move } from "./Move";

const fill: React.CSSProperties = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

// A moment of the fight footage, in black and white.
export const Clip: React.FC<{
  at: number; // second of the source film where the shot starts
  dur: number;
  look?: Look;
  zoom?: [number, number];
  origin?: string;
  shake?: number;
  seed: string;
}> = ({ at, dur, look = "bw", zoom, origin, shake, seed }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black", overflow: "hidden" }}>
      <AbsoluteFill style={{ filter: LOOKS[look] }}>
        <Move dur={dur} zoom={zoom} origin={origin} shake={shake} seed={seed}>
          {/* OffthreadVideo: frames extracted by ffmpeg. The @remotion/media
              player drew some frames as a 3x3 mosaic during renders. */}
          <OffthreadVideo
            src={staticFile("media/footage.mp4")}
            trimBefore={Math.round(at * FPS)}
            muted
            style={fill}
          />
        </Move>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// A black panther photograph, in black and white.
export const Still: React.FC<{
  src: string;
  dur: number;
  look?: Look;
  position?: string;
  zoom?: [number, number];
  origin?: string;
  shake?: number;
  seed: string;
}> = ({ src, dur, look = "dark", position = "50% 50%", zoom, origin, shake, seed }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black", overflow: "hidden" }}>
      <Move dur={dur} zoom={zoom} origin={origin} shake={shake} seed={seed}>
        <Img
          src={staticFile(src)}
          style={{ ...fill, objectPosition: position, filter: LOOKS[look] }}
        />
      </Move>
    </AbsoluteFill>
  );
};

export const Solid: React.FC<{ color: string }> = ({ color }) => (
  <AbsoluteFill style={{ backgroundColor: color }} />
);
