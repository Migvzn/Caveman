import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Emblem } from "./scenes/Emblem";
import { Plate } from "./scenes/Plate";
import { Signature } from "./scenes/Signature";
import { Title } from "./scenes/Title";

const CUT = 14;

// Six scenes and five cross-fades of 14 frames: 70 + 80 + 84 + 74 + 84 + 96 - 5 x 14 = 418 frames.
export const TEASER_FRAMES = 70 + 80 + 84 + 74 + 84 + 96 - 5 * CUT;

export const Teaser: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Emblem" durationInFrames={70}>
      <Emblem />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: CUT })} />
    <TransitionSeries.Sequence name="Title" durationInFrames={80}>
      <Title />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: CUT })} />
    <TransitionSeries.Sequence name="Kimono" durationInFrames={84}>
      <Plate photo="hide-gi-front.jpg" numeral="I" kicker="Kimono" name="Kimono Signature" />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: CUT })} />
    <TransitionSeries.Sequence name="Collar" durationInFrames={74}>
      <Plate photo="hide-gi-back.jpg" numeral="II" kicker="The house" name="The art of restraint." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: CUT })} />
    <TransitionSeries.Sequence name="Bag" durationInFrames={84}>
      <Plate photo="hide-bag.jpg" numeral="III" kicker="Bag" name="Le Sac Baril" />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: CUT })} />
    <TransitionSeries.Sequence name="Signature" durationInFrames={96}>
      <Signature />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
