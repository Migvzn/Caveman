import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Clip, Solid, Still } from "./components/Media";
import { TitleCard } from "./components/TitleCard";
import { EndCard } from "./components/EndCard";
import { BurstLight, FxDefs, Grain, Vignette } from "./components/Overlays";
import "./theme";

export const WORD = "HIDE";

type Shot = {
  name: string;
  from: number; // frames at 30 fps; cut points copied from the reference edit
  to: number;
  render: (dur: number) => React.ReactNode;
};

const P = {
  stare: "media/panther-stare.jpg",
  eye: "media/panther-eye.jpg",
  branch: "media/panther-branch.jpg",
  walk: "media/panther-walk.jpg",
};

const SHOTS: Shot[] = [
  { name: "Hood", from: 0, to: 9, render: (d) => <Clip seed="a" at={0.1} dur={d} look="night" zoom={[1.08, 1.14]} /> },
  { name: "Panther on branch", from: 9, to: 21, render: (d) => <Still seed="b" src={P.branch} dur={d} position="50% 40%" zoom={[1.25, 1.45]} origin="55% 45%" shake={5} /> },
  { name: "Flash", from: 21, to: 23, render: (d) => <Clip seed="c" at={7.0} dur={d} look="blown" /> },
  { name: "Knockdown", from: 23, to: 32, render: (d) => <Clip seed="d" at={8.1} dur={d} look="lift" shake={10} zoom={[1.1, 1.2]} /> },
  { name: "Ink", from: 32, to: 35, render: (d) => <Clip seed="e" at={12.3} dur={d} look="ink" /> },
  { name: "Ground", from: 35, to: 48, render: (d) => <Clip seed="f" at={10.6} dur={d} shake={6} /> },
  { name: "White", from: 48, to: 50, render: () => <Solid color="#F4F4F4" /> },
  { name: "Panther stare", from: 50, to: 66, render: (d) => <Still seed="g" src={P.stare} dur={d} zoom={[1.55, 1.9]} origin="47% 50%" shake={8} /> },
  { name: "HIDE red", from: 66, to: 79, render: (d) => <TitleCard word={WORD} variant="red" dur={d} startX={-4} endX={-230} image={P.stare} /> },
  { name: "HIDE burn", from: 79, to: 81, render: (d) => <TitleCard word={WORD} variant="glitchDark" dur={d} startX={-238} endX={-248} image={P.stare} /> },
  { name: "HIDE burn 2", from: 81, to: 83, render: (d) => <TitleCard word={WORD} variant="glitchLight" dur={d} startX={-252} endX={-262} image={P.stare} /> },
  { name: "Roar inverted", from: 83, to: 86, render: (d) => <Clip seed="h" at={4.5} dur={d} look="inverted" /> },
  { name: "Roar", from: 86, to: 96, render: (d) => <Clip seed="i" at={4.6} dur={d} look="night" shake={8} zoom={[1.06, 1.16]} /> },
  { name: "Black", from: 96, to: 103, render: () => <Solid color="black" /> },
  { name: "Threshold", from: 103, to: 105, render: (d) => <Clip seed="j" at={11.0} dur={d} look="threshold" /> },
  { name: "Ground close", from: 105, to: 118, render: (d) => <Clip seed="k" at={11.07} dur={d} zoom={[1.35, 1.5]} shake={6} /> },
  { name: "High key", from: 118, to: 120, render: (d) => <Clip seed="l" at={13.0} dur={d} look="highKey" /> },
  { name: "Opponent down", from: 120, to: 137, render: (d) => <Clip seed="m" at={8.5} dur={d} look="lift" /> },
  { name: "Cage top", from: 137, to: 158, render: (d) => <Clip seed="n" at={14.3} dur={d} /> },
  { name: "Team", from: 158, to: 173, render: (d) => <Clip seed="o" at={15.75} dur={d} look="lift" /> },
  { name: "Panther walk", from: 173, to: 187, render: (d) => <Still seed="p" src={P.walk} dur={d} look="highKey" zoom={[1.75, 1.9]} origin="92% 108%" shake={3} /> },
  { name: "Black 2", from: 187, to: 189, render: () => <Solid color="black" /> },
  { name: "Panther eye", from: 189, to: 206, render: (d) => <Still seed="q" src={P.eye} dur={d} position="50% 30%" zoom={[1.1, 1.32]} origin="60% 30%" shake={7} /> },
  { name: "Face-off", from: 206, to: 222, render: (d) => <Clip seed="r" at={7.0} dur={d} shake={5} /> },
  {
    name: "Burst",
    from: 222,
    to: 225,
    render: (d) => (
      <>
        <Clip seed="s" at={9.4} dur={d} look="burst" zoom={[1.0, 1.12]} />
        <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.6, translate: "-16px 0px" }}>
          <Clip seed="s" at={9.4} dur={d} look="burstRed" zoom={[1.0, 1.12]} />
        </AbsoluteFill>
        <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.6, translate: "16px 0px" }}>
          <Clip seed="s" at={9.4} dur={d} look="burstCyan" zoom={[1.0, 1.12]} />
        </AbsoluteFill>
        <BurstLight />
      </>
    ),
  },
  { name: "Cage lights", from: 225, to: 241, render: (d) => <Clip seed="t" at={9.5} dur={d} shake={4} /> },
  { name: "Chaos", from: 241, to: 248, render: (d) => <Clip seed="u" at={12.0} dur={d} look="highKey" shake={14} /> },
  { name: "Flags", from: 248, to: 258, render: (d) => <Clip seed="v" at={16.3} dur={d} look="lift" /> },
  { name: "Logo", from: 258, to: 315, render: () => <EndCard /> },
];

export const DURATION = SHOTS[SHOTS.length - 1].to;

export const HideEdit: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <FxDefs />
      {SHOTS.map((s) => (
        <Sequence key={s.name} name={s.name} from={s.from} durationInFrames={s.to - s.from} premountFor={15}>
          {s.render(s.to - s.from)}
        </Sequence>
      ))}
      <Vignette />
      <Grain />
      {/* Sound of the reference edit (original sound by @branlovesbjj, inspired by @nomad.vfx). */}
      <Audio src={staticFile("media/sound.m4a")} />
    </AbsoluteFill>
  );
};
